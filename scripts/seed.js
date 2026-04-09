/**
 * SafariFlix Seed Script
 * Run: node scripts/seed.js
 * Seeds the database with sample users, movies, reviews, and comments.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User     = require('../models/User');
const Movie    = require('../models/Movie');
const { Review, Comment, Activity } = require('../models/Review');

const MONGO = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/safariflix';

const sampleUsers = [
  { username: 'jmwangi',      email: 'james@safariflix.ke',  password: 'Password123!', bio: 'Kenyan filmmaker. Director of Nairobi Nights.' },
  { username: 'wanjiku_films',email: 'wanjiku@safariflix.ke',password: 'Password123!', bio: 'Storyteller from Nairobi.' },
  { username: 'amina_prod',   email: 'amina@safariflix.ke',  password: 'Password123!', bio: 'Coastal film producer.' },
  { username: 'kevo254',      email: 'kevo@safariflix.ke',   password: 'Password123!', bio: 'Comedy & drama from Eastlands.' },
  { username: 'otieno_fw',    email: 'otieno@safariflix.ke', password: 'Password123!', bio: 'Kisumu-based filmmaker.' },
];

const sampleMovies = [
  { title: 'Nairobi Nights',   description: 'A gripping thriller set in Nairobi where corruption meets courage.',   category: 'local',   genre: 'Drama',     language: 'Swahili', year: 2024, duration: 112, director: 'James Mwangi',    youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['nairobi', 'thriller', 'corruption'] },
  { title: 'Pwani Ya Damu',    description: 'A coastal thriller involving fishing communities and hidden treasure.', category: 'swahili', genre: 'Thriller',  language: 'Swahili', year: 2024, duration: 98,  director: 'Amina Hassan',    youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['coast', 'mombasa', 'swahili'] },
  { title: 'Kirinyaga',        description: 'An epic adventure across the sacred mountain of Kenya.',               category: 'kikuyu',  genre: 'Adventure', language: 'Kikuyu',  year: 2023, duration: 134, director: 'Peter Kamau',     youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['mountain', 'kikuyu', 'heritage'] },
  { title: 'Nam Lolwe',        description: 'A romantic story set on the shores of Lake Victoria.',                 category: 'luo',     genre: 'Romance',   language: 'Luo',     year: 2024, duration: 105, director: 'Grace Otieno',   youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['lake', 'kisumu', 'luo', 'romance'] },
  { title: 'Matatu Madness',   description: 'A hilarious comedy following matatu operators in Nairobi.',            category: 'local',   genre: 'Comedy',    language: 'Mixed',   year: 2024, duration: 89,  director: 'Kevin Odhiambo', youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['comedy', 'matatu', 'nairobi'] },
  { title: 'Mama Kenya',       description: 'A powerful drama about motherhood and sacrifice in modern Kenya.',     category: 'local',   genre: 'Drama',     language: 'Swahili', year: 2023, duration: 122, director: 'Wanjiru Njoroge', youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['family', 'drama', 'kenya'] },
  { title: 'Dholuo Dreams',    description: 'A musical journey through Luo culture and tradition.',                 category: 'luo',     genre: 'Musical',   language: 'Luo',     year: 2024, duration: 95,  director: 'Akello Ochieng',  youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['luo', 'music', 'culture'] },
  { title: 'Zanzibar Roses',   description: 'A sweeping romantic film set in the islands off East Africa.',        category: 'swahili', genre: 'Romance',   language: 'Swahili', year: 2023, duration: 108, director: 'Fatuma Ali',     youtubeId: 'dQw4w9WgXcQ', sourceType: 'youtube', tags: ['zanzibar', 'romance', 'swahili'] },
];

async function seed() {
  try {
    await mongoose.connect(MONGO);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Movie.deleteMany({}),
      Review.deleteMany({}),
      Comment.deleteMany({}),
      Activity.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // Create users
    const users = await User.create(sampleUsers);
    console.log(`Created ${users.length} users`);

    // Create movies (assign to users round-robin)
    const movies = await Movie.create(
      sampleMovies.map((m, i) => ({ ...m, uploadedBy: users[i % users.length]._id }))
    );
    console.log(`Created ${movies.length} movies`);

    // Create reviews
    const reviewTexts = [
      'Absolutely brilliant! A true showcase of Kenyan talent. Proud to be Kenyan watching this.',
      'Great story and amazing cinematography. The acting is top-notch throughout.',
      'Very entertaining! Could have been longer but every minute counts.',
      'One of the best Kenyan films I have seen in years. A must-watch!',
      'Solid production value. The soundtrack is phenomenal.',
    ];

    const reviews = [];
    for (let i = 0; i < movies.length; i++) {
      const movie = movies[i];
      for (let j = 0; j < 3; j++) {
        const user = users[(i + j + 1) % users.length];
        reviews.push({ movie: movie._id, user: user._id, rating: 4 + (j % 2), text: reviewTexts[(i + j) % reviewTexts.length] });
      }
    }
    await Review.create(reviews);
    console.log(`Created ${reviews.length} reviews`);

    // Update movie ratings
    await Promise.all(movies.map(m => m.updateRating()));

    // Create comments
    const commentTexts = [
      'Just watched this — absolutely loved it! 🇰🇪🔥',
      'The director really outdid themselves here. Stunning visuals!',
      'Watched this with my family, everyone enjoyed it. More please!',
      'Downloaded it last night — worth every MB 😂',
      'Kenyan cinema is on the rise! This proves it.',
    ];
    const commentDocs = [];
    for (let i = 0; i < movies.length; i++) {
      for (let j = 0; j < 2; j++) {
        const user = users[(i + j) % users.length];
        commentDocs.push({ movie: movies[i]._id, user: user._id, text: commentTexts[(i + j) % commentTexts.length] });
      }
    }
    await Comment.create(commentDocs);
    console.log(`Created ${commentDocs.length} comments`);

    // Create follow relationships
    await User.findByIdAndUpdate(users[0]._id, { $addToSet: { following: users[1]._id } });
    await User.findByIdAndUpdate(users[1]._id, { $addToSet: { followers: users[0]._id } });

    // Mark first movie as featured
    await Movie.findByIdAndUpdate(movies[0]._id, { isFeatured: true });

    console.log('\n✅  Seed complete!\n');
    console.log('Sample login credentials:');
    sampleUsers.forEach(u => console.log(`  ${u.email}  /  ${u.password}`));
  } catch (err) {
    console.error('Seed error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
