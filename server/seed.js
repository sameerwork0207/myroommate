import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Listing from './models/Listing.js';
import { hashPassword } from './utils/auth.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const seedDB = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected.');

    const adminPhone = 'admin123';
    const ownerPhone = 'owner123';
    const defaultPassword = 'password123';

    // Check if admin exists
    let admin = await User.findOne({ phone: adminPhone });
    if (!admin) {
      admin = await User.create({
        name: 'System Admin',
        phone: adminPhone,
        role: 'admin',
        password: await hashPassword(defaultPassword)
      });
      console.log('Created Admin user.');
    } else {
      console.log('Admin already exists.');
    }

    // Check if owner exists
    let owner = await User.findOne({ phone: ownerPhone });
    if (!owner) {
      owner = await User.create({
        name: 'Property Owner',
        phone: ownerPhone,
        role: 'owner',
        password: await hashPassword(defaultPassword)
      });
      console.log('Created Owner user.');
    } else {
      console.log('Owner already exists.');
    }

    // Create sample listings for public browsing and admin review
    const listings = [
      {
        title: 'Cozy Studio in City Center',
        rent: 12000,
        location: 'Mumbai Central',
        amenities: ['WiFi', 'AC', 'Furnished', 'Washing Machine'],
        images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&q=80&w=800'],
        status: 'approved',
        ownerId: owner._id
      },
      {
        title: 'Spacious 2BHK for Students',
        rent: 25000,
        location: 'Koramangala, Bangalore',
        amenities: ['WiFi', 'Power Backup', 'Gym', 'Parking'],
        images: ['https://images.unsplash.com/photo-1502672260266-1c1e52409818?auto=format&fit=crop&q=80&w=800'],
        status: 'approved',
        ownerId: owner._id
      },
      {
        title: 'Budget PG near University',
        rent: 6000,
        location: 'North Campus, Delhi',
        amenities: ['Meals Included', 'WiFi', 'Laundry'],
        images: ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&q=80&w=800'],
        status: 'approved',
        ownerId: owner._id
      },
      {
        title: 'Premium En-suite Room',
        rent: 18000,
        location: 'Bandra West, Mumbai',
        amenities: ['AC', 'Attached Bath', 'Cleaning Service', 'WiFi'],
        images: ['https://images.unsplash.com/photo-1499916078039-922301b0eb9b?auto=format&fit=crop&q=80&w=800'],
        status: 'pending', // Make one pending to show in admin dashboard
        ownerId: owner._id
      },
      {
        title: 'Shared Flat in Tech Park Area',
        rent: 9500,
        location: 'HSR Layout, Bangalore',
        amenities: ['WiFi', 'Fully Furnished', 'Maid Service'],
        images: ['https://images.unsplash.com/photo-1501183638710-841dd1904471?auto=format&fit=crop&q=80&w=800'],
        status: 'approved',
        ownerId: owner._id
      }
    ];

    await Listing.insertMany(listings);
    console.log(`Created ${listings.length} sample listings.`);

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding DB:', error);
    process.exit(1);
  }
};

seedDB();
