import crypto from 'crypto';
import request from 'supertest';
import { newDb } from 'pg-mem';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const dbModule = require('../src/db/pool');
const { seed } = require('../src/db/seed');
const app = require('../src/app');

let memPool;
let customerToken;
let providerToken;
let adminToken;
let secondCustomerToken;
let serviceList = [];
let customerAddressId;

describe('HomeEase API Security, Business Logic & Workflow', () => {
  beforeAll(async () => {
    const mem = newDb({ autoCreateForeignKeyIndices: true });

    mem.registerExtension('pgcrypto', () => {});

    // Register gen_random_uuid() and round() for pg-mem compatibility
    mem.public.registerFunction({
      name: 'gen_random_uuid',
      returns: mem.public.getType('uuid'),
      impure: true,
      implementation: () => crypto.randomUUID(),
    });
    mem.public.registerFunction({
      name: 'round',
      args: [mem.public.getType('float')],
      returns: mem.public.getType('float'),
      implementation: (val) => (val === null || val === undefined ? null : Math.round(val)),
    });

    const { Pool } = mem.adapters.createPg();
    memPool = new Pool();
    dbModule.setPool(memPool);

    await seed(memPool);

    // Login demo accounts
    const custLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@homeease.app', password: 'Customer123!' });
    expect(custLogin.status).toBe(200);
    customerToken = custLogin.body.token;

    const provLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'provider@homeease.app', password: 'Provider123!' });
    expect(provLogin.status).toBe(200);
    providerToken = provLogin.body.token;

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@homeease.app', password: 'Admin123!' });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.token;

    // Register a second customer for conflict/ownership tests
    const secondCust = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Second Customer',
        email: 'customer2@homeease.app',
        password: 'Password123!',
        role: 'CUSTOMER',
      });
    expect(secondCust.status).toBe(201);
    secondCustomerToken = secondCust.body.token;

    const servicesRes = await request(app).get('/api/services');
    expect(servicesRes.status).toBe(200);
    serviceList = servicesRes.body.services;
    expect(serviceList.length).toBeGreaterThanOrEqual(7);

    const addrRes = await request(app)
      .get('/api/addresses')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(addrRes.status).toBe(200);
    customerAddressId = addrRes.body.addresses[0].id;
  });

  afterAll(async () => {
    if (memPool) {
      await memPool.end();
    }
  });

  it('1. Customer receives 403 when accessing provider-only and admin-only actions', async () => {
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        service_id: serviceList[0].id,
        address_id: customerAddressId,
        booking_date: '2026-12-20',
        time_slot: '09:00-10:00',
      });
    expect(createRes.status).toBe(201);
    const bookingId = createRes.body.booking.id;

    // Customer tries provider-only endpoints
    const acceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(acceptRes.status).toBe(403);

    const startRes = await request(app)
      .patch(`/api/bookings/${bookingId}/start`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(startRes.status).toBe(403);

    const completeRes = await request(app)
      .patch(`/api/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${customerToken}`);
    expect(completeRes.status).toBe(403);

    const statsRes = await request(app)
      .get('/api/provider/stats')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(statsRes.status).toBe(403);

    // Customer tries admin-only endpoint
    const adminRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(adminRes.status).toBe(403);
  });

  it('2. Invalid booking status transitions are rejected', async () => {
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        service_id: serviceList[1].id,
        address_id: customerAddressId,
        booking_date: '2026-12-21',
        time_slot: '11:00-12:00',
      });
    expect(createRes.status).toBe(201);
    const bookingId = createRes.body.booking.id;

    // Cannot complete a PENDING booking
    const completePending = await request(app)
      .patch(`/api/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(completePending.status).toBe(403); // not assigned yet

    // Accept booking
    const acceptRes = await request(app)
      .patch(`/api/bookings/${bookingId}/accept`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.booking.status).toBe('ACCEPTED');

    // Cannot complete an ACCEPTED booking before starting it
    const completeAccepted = await request(app)
      .patch(`/api/bookings/${bookingId}/complete`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(completeAccepted.status).toBe(409);

    // Customer cannot cancel an ACCEPTED booking
    const customerCancelAccepted = await request(app)
      .patch(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Changed my mind' });
    expect(customerCancelAccepted.status).toBe(409);
  });

  it('3. Duplicate bookings, overlapping provider bookings, and duplicate reviews are prevented', async () => {
    // Create booking A
    const bookingA = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        service_id: serviceList[2].id,
        address_id: customerAddressId,
        booking_date: '2026-12-22',
        time_slot: '14:00-15:00',
      });
    expect(bookingA.status).toBe(201);

    // Duplicate booking for same customer, service, date, time slot -> 409
    const duplicateCustomerBooking = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        service_id: serviceList[2].id,
        address_id: customerAddressId,
        booking_date: '2026-12-22',
        time_slot: '14:00-15:00',
      });
    expect(duplicateCustomerBooking.status).toBe(409);

    // Second customer books the same date and time slot
    const bookingB = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${secondCustomerToken}`)
      .send({
        service_id: serviceList[3].id,
        address: {
          label: 'Home',
          street: '99 Oak Ave',
          city: 'Austin',
          state: 'TX',
          postal_code: '78702',
        },
        booking_date: '2026-12-22',
        time_slot: '14:00-15:00',
      });
    expect(bookingB.status).toBe(201);

    // Provider accepts booking A
    const acceptA = await request(app)
      .patch(`/api/bookings/${bookingA.body.booking.id}/accept`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(acceptA.status).toBe(200);

    // Provider tries to accept overlapping booking B at same date & slot -> 409
    const acceptB = await request(app)
      .patch(`/api/bookings/${bookingB.body.booking.id}/accept`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(acceptB.status).toBe(409);

    // Review on non-completed booking A -> 400
    const earlyReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ booking_id: bookingA.body.booking.id, rating: 5, comment: 'Too early' });
    expect(earlyReview.status).toBe(400);

    // Complete full workflow: Start -> Complete -> Review -> Duplicate Review
    const startA = await request(app)
      .patch(`/api/bookings/${bookingA.body.booking.id}/start`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(startA.status).toBe(200);
    expect(startA.body.booking.status).toBe('IN_PROGRESS');

    const completeA = await request(app)
      .patch(`/api/bookings/${bookingA.body.booking.id}/complete`)
      .set('Authorization', `Bearer ${providerToken}`);
    expect(completeA.status).toBe(200);
    expect(completeA.body.booking.status).toBe('COMPLETED');

    const firstReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        booking_id: bookingA.body.booking.id,
        rating: 5,
        comment: 'Excellent service!',
      });
    expect(firstReview.status).toBe(201);

    // Duplicate review for same booking -> 409
    const dupReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        booking_id: bookingA.body.booking.id,
        rating: 4,
        comment: 'Second review should fail',
      });
    expect(dupReview.status).toBe(409);

    // Verify Admin dashboard reflects completed bookings
    const dashRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.summary.completed_bookings).toBeGreaterThanOrEqual(2);
  });
});
