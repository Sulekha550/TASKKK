const bcrypt = require('bcryptjs');
const db = require('./pool');
const { migrate } = require('./migrate');

const CATEGORIES = [
  {
    name: 'Home Cleaning',
    slug: 'home-cleaning',
    description: 'Deep home, kitchen, bathroom, and sofa sanitization.',
    icon: 'sparkles',
  },
  {
    name: 'Electrician',
    slug: 'electrician',
    description: 'Wiring, switchboards, lighting, and ceiling fan installation.',
    icon: 'zap',
  },
  {
    name: 'Plumbing',
    slug: 'plumbing',
    description: 'Leak repairs, pipe fitting, faucet and drain maintenance.',
    icon: 'droplets',
  },
  {
    name: 'AC Repair',
    slug: 'ac-repair',
    description: 'AC servicing, gas refill, coil cleaning, and cooling diagnostics.',
    icon: 'wind',
  },
  {
    name: 'Appliance Repair',
    slug: 'appliance-repair',
    description: 'Washer, refrigerator, microwave, and dishwasher repair.',
    icon: 'wrench',
  },
  {
    name: 'Painting',
    slug: 'painting',
    description: 'Interior wall painting, touch-ups, and waterproofing.',
    icon: 'paintbrush',
  },
  {
    name: 'Pest Control',
    slug: 'pest-control',
    description: 'Safe residential pest, termite, and cockroach treatments.',
    icon: 'shield',
  },
];

const SERVICES = [
  {
    categorySlug: 'home-cleaning',
    name: 'Full Home Deep Cleaning (2 BHK)',
    description:
      'Thorough room-by-room sanitization including floors, windows, kitchen degreasing, and bathroom descaling using eco-safe products.',
    price: 89.0,
    duration_minutes: 180,
    image_url:
      'https://images.unsplash.com/photo-1581578731548-c6464?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'home-cleaning',
    name: 'Kitchen & Chimney Degreasing',
    description:
      'Intensive removal of grease, grime, and stains from countertops, backsplash, cabinets, and exhaust hood.',
    price: 49.0,
    duration_minutes: 90,
    image_url:
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'electrician',
    name: 'Smart Switch & Socket Installation',
    description:
      'Safe installation or replacement of modular switches, power sockets, and smart dimmers with circuit testing.',
    price: 35.0,
    duration_minutes: 60,
    image_url:
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'electrician',
    name: 'Ceiling Fan & Lighting Setup',
    description:
      'Complete mounting, balancing, and wiring for ceiling fans, chandeliers, or LED panel fixtures.',
    price: 42.0,
    duration_minutes: 60,
    image_url:
      'https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'plumbing',
    name: 'Tap, Mixer & Leak Repair',
    description:
      'Precision diagnosis and repair of dripping faucets, shower mixers, and under-sink pipe leaks.',
    price: 39.0,
    duration_minutes: 60,
    image_url:
      'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'ac-repair',
    name: 'Split AC Foam-Jet Servicing',
    description:
      'Deep jet cleaning of indoor evaporator coils, drain line flushing, filter wash, and airflow optimization.',
    price: 55.0,
    duration_minutes: 75,
    image_url:
      'https://images.unsplash.com/photo-1631545806609-35d4ae4423b4?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'appliance-repair',
    name: 'Washing Machine Diagnostics & Repair',
    description:
      'Troubleshooting spin issues, drainage blockages, drum noise, and error codes for front/top-load washers.',
    price: 45.0,
    duration_minutes: 75,
    image_url:
      'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'painting',
    name: 'Accent Wall & Room Refresh Painting',
    description:
      'Surface preparation, putty touch-up, primer coat, and two coats of low-VOC washable matte emulsion.',
    price: 120.0,
    duration_minutes: 240,
    image_url:
      'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=800&q=80',
  },
  {
    categorySlug: 'pest-control',
    name: 'General Gel & Spray Pest Shield',
    description:
      'Odorless gel baiting and targeted perimeter spray to eliminate cockroaches, ants, and crawling insects.',
    price: 59.0,
    duration_minutes: 90,
    image_url:
      'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80',
  },
];

async function seed(pool = db.getPool()) {
  await migrate(pool);

  // 1. Seed Categories
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    const res = await pool.query(
      `INSERT INTO categories (name, slug, description, icon, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon
       RETURNING id, slug`,
      [cat.name, cat.slug, cat.description, cat.icon]
    );
    categoryMap[res.rows[0].slug] = res.rows[0].id;
  }

  // 2. Seed Services
  const serviceIds = [];
  for (const svc of SERVICES) {
    const existing = await pool.query(
      'SELECT id FROM services WHERE name = $1',
      [svc.name]
    );
    if (existing.rows.length === 0) {
      const inserted = await pool.query(
        `INSERT INTO services (category_id, name, description, price, duration_minutes, image_url, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)
         RETURNING id`,
        [
          categoryMap[svc.categorySlug],
          svc.name,
          svc.description,
          svc.price,
          svc.duration_minutes,
          svc.image_url,
        ]
      );
      serviceIds.push({ id: inserted.rows[0].id, price: svc.price });
    } else {
      serviceIds.push({ id: existing.rows[0].id, price: svc.price });
    }
  }

  // 3. Seed Demo Users
  const customerHash = await bcrypt.hash('Customer123!', 10);
  const providerHash = await bcrypt.hash('Provider123!', 10);
  const adminHash = await bcrypt.hash('Admin123!', 10);

  const upsertUser = async ({
    name,
    email,
    passwordHash,
    phone,
    role,
    providerStatus,
    specialty,
  }) => {
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    if (existing.rows.length > 0) {
      return existing.rows[0].id;
    }
    const inserted = await pool.query(
      `INSERT INTO users (name, email, password_hash, phone, role, provider_status, specialty, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING id`,
      [name, email, passwordHash, phone, role, providerStatus, specialty]
    );
    return inserted.rows[0].id;
  };

  const customerId = await upsertUser({
    name: 'Alex Morgan',
    email: 'customer@homeease.app',
    passwordHash: customerHash,
    phone: '+1 555-0101',
    role: 'CUSTOMER',
    providerStatus: null,
    specialty: null,
  });

  const providerId = await upsertUser({
    name: 'Marcus Vance',
    email: 'provider@homeease.app',
    passwordHash: providerHash,
    phone: '+1 555-0102',
    role: 'PROVIDER',
    providerStatus: 'APPROVED',
    specialty: 'Home Cleaning & AC Maintenance',
  });

  await upsertUser({
    name: 'Elena Rostova',
    email: 'pending.provider@homeease.app',
    passwordHash: providerHash,
    phone: '+1 555-0103',
    role: 'PROVIDER',
    providerStatus: 'PENDING',
    specialty: 'Electrical & Smart Home',
  });

  await upsertUser({
    name: 'HomeEase Admin',
    email: 'admin@homeease.app',
    passwordHash: adminHash,
    phone: '+1 555-0100',
    role: 'ADMIN',
    providerStatus: null,
    specialty: null,
  });

  // 4. Seed Default Address for Customer
  let addressId;
  const existingAddr = await pool.query(
    'SELECT id FROM addresses WHERE user_id = $1 LIMIT 1',
    [customerId]
  );
  if (existingAddr.rows.length === 0) {
    const addrRes = await pool.query(
      `INSERT INTO addresses (user_id, label, street, city, state, postal_code, notes, is_default)
       VALUES ($1, 'Home', '742 Evergreen Terrace, Apt 4B', 'Austin', 'TX', '78701', 'Gate code #4410', TRUE)
       RETURNING id`,
      [customerId]
    );
    addressId = addrRes.rows[0].id;
  } else {
    addressId = existingAddr.rows[0].id;
  }

  // 5. Seed Sample Completed Booking + Review (if no bookings exist yet)
  const existingBookings = await pool.query(
    'SELECT COUNT(*)::int AS cnt FROM bookings'
  );
  if (existingBookings.rows[0].cnt === 0 && serviceIds.length >= 2) {
    const completedRes = await pool.query(
      `INSERT INTO bookings (
         customer_id, provider_id, service_id, address_id,
         booking_date, time_slot, status, total_price, notes,
         accepted_at, started_at, completed_at
       )
       VALUES (
         $1, $2, $3, $4,
         CURRENT_DATE - INTERVAL '2 days', '10:00-11:00', 'COMPLETED', $5, 'Please bring eco-friendly supplies.',
         NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'
       )
       RETURNING id`,
      [customerId, providerId, serviceIds[0].id, addressId, serviceIds[0].price]
    );

    await pool.query(
      `INSERT INTO reviews (booking_id, customer_id, provider_id, service_id, rating, comment)
       VALUES ($1, $2, $3, $4, 5, 'Spotless work! Marcus arrived on time and left the apartment sparkling.')`,
      [completedRes.rows[0].id, customerId, providerId, serviceIds[0].id]
    );

    // Also add one PENDING booking so provider & admin immediately see an incoming request
    await pool.query(
      `INSERT INTO bookings (
         customer_id, service_id, address_id,
         booking_date, time_slot, status, total_price, notes
       )
       VALUES (
         $1, $2, $3,
         CURRENT_DATE + INTERVAL '1 day', '14:00-15:00', 'PENDING', $4, 'Kitchen sink faucet is dripping.'
       )`,
      [customerId, serviceIds[4]?.id || serviceIds[1].id, addressId, serviceIds[4]?.price || serviceIds[1].price]
    );
  }
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('Database seed completed successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seed };
