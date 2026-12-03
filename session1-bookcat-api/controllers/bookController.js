const bookModel = require('../models/bookModel');

async function getAllBooks(req, res) {
    const { title } = req.query;
    try {
        const books = await bookModel.getAllBooks(title);
        res.status(200).json(books);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

async function getBookByIsbn(req, res) {
    try {
        const book = await bookModel.getBookByIsbn(req.params.isbn);
        if (!book) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(book);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function createBook(req, res) {
    const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;
    try {
        const createdBook = await bookModel.createBookWithAuthor({
            isbn,
            title,
            yearPublish,
            publisherId,
            bookCat,
            authorId
        });
        res.status(201).json(createdBook);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

module.exports = {
    getAllBooks,
    getBookByIsbn,
    createBook
};