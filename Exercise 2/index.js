require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');

// Initialize Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME || 'exercise2',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  }
);

// Q1: Define the models and their relationships

const Author = sequelize.define('Author', {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  birthYear: {
    type: DataTypes.INTEGER
  }
});

const Book = sequelize.define('Book', {
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  publicationYear: {
    type: DataTypes.INTEGER
  },
  pages: {
    type: DataTypes.INTEGER
  }
});

// Relationships
Author.hasMany(Book);
Book.belongsTo(Author);

async function run() {
  try {
    await sequelize.sync({ force: true });
    console.log("Database synchronized.\n");

    console.log("Creating sample data...");
    const ronan = await Author.create({ name: 'Ronan The Best', birthYear: 1990 });
    const kim = await Author.create({ name: 'Kim Ang', birthYear: 1995 });
    const hok = await Author.create({ name: 'Hok Tim', birthYear: 2015 });

    await Book.bulkCreate([
      { title: 'The Great Adventures of Ronan', publicationYear: 2020, pages: 300, AuthorId: ronan.id },
      { title: 'Ronan Strikes Back', publicationYear: 2022, pages: 450, AuthorId: ronan.id },
      { title: 'Coding with Kim', publicationYear: 2019, pages: 200, AuthorId: kim.id },
      { title: 'Kim\'s Guide to the Galaxy', publicationYear: 2021, pages: 350, AuthorId: kim.id },
      { title: 'Hok Tim\'s Fairy Tales', publicationYear: 2024, pages: 150, AuthorId: hok.id },
      { title: 'Learning ABC with Hok Tim', publicationYear: 2025, pages: 50, AuthorId: hok.id },
    ]);
    console.log("Sample data created.\n");

    //Queries

    // 1. Fetch all books by a given author (e.g., Kim Ang)
    console.log("--- Q3.1: Fetch all books by a given author (Kim Ang) ---");
    const kimsBooks = await Book.findAll({ where: { AuthorId: kim.id } });
    kimsBooks.forEach(b => console.log(`- ${b.title} (${b.publicationYear}), ${b.pages} pages`));
    console.log();

    // 2. Create a new book for an existing author using .createBook()
    console.log("--- Q3.2: Create a new book for an existing author using .createBook() ---");
    const newBook = await ronan.createBook({
      title: 'Ronan\'s Final Chapter',
      publicationYear: 2026,
      pages: 500
    });
    console.log(`Created new book: "${newBook.title}" for ${ronan.name}\n`);

    // 3. List all authors along with their books (include)
    console.log("--- Q3.3: List all authors along with their books (include) ---");
    const authorsWithBooks = await Author.findAll({
      include: Book
    });

    authorsWithBooks.forEach(author => {
      console.log(`Author: ${author.name} (Born: ${author.birthYear})`);
      author.Books.forEach(book => {
        console.log(`  -> Book: "${book.title}" (Year: ${book.publicationYear}, Pages: ${book.pages})`);
      });
      console.log();
    });

  } catch (error) {
    console.error("Error executing queries:", error);
  } finally {
    await sequelize.close();
  }
}

run();
