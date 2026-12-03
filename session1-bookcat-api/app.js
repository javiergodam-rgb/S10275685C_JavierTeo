require('dotenv').config();

const express = require('express');
const sql = require('mssql');
const Joi = require('joi');
const app = express();
app.use(express.json());

const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).required()
});

// Database configuration
const dbConfig = {
    server: process.env.DB_SERVER,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
        trustServerCertificate: true
    }
};

// Home route
app.get('/', (req, res) => {
    res.send('Welcome to the Book Category API');
});

// Categories route
app.get('/categories', (req, res) => {
    res.json([
        { id: 1, name: 'Fiction' },
        { id: 2, name: 'Non-Fiction' },
        { id: 3, name: 'Biography' }
    ]);
});

// About route
app.get('/about', (req, res) => {
    res.send('I am a student at Ngee Ann Polytechnic. I am learning Backend Development.');
});

// GET all authors
app.get('/authors', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const result = await connection.request()
            .query('SELECT AuthorID, Name FROM Author');

        res.status(200).json(result.recordset);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// GET one author
app.get('/authors/:id', async (req, res) => {
    const authorId = Number(req.params.id);

    if (!Number.isInteger(authorId) || authorId <= 0) {
        return res.status(400).json({
            error: 'Invalid author id'
        });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();
        request.input('id', sql.Int, authorId);

        const result = await request.query(
            'SELECT AuthorID, Name FROM Author WHERE AuthorID = @id'
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({
                error: 'Not found'
            });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// POST a new author
app.post('/authors', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        request.input('id', req.body.id);
        request.input('name', req.body.name);

        const result = await request.query(
            'INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)'
        );

        res.status(201).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// PUT - Update an author
app.put('/authors/:id', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();

        request.input('id', sql.Int, Number(req.params.id));
        request.input('name', req.body.name);

        const result = await request.query(
            'UPDATE Author SET Name = @name OUTPUT INSERTED.* WHERE AuthorID = @id'
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({
                error: 'Not found'
            });
        }

        res.status(200).json(result.recordset[0]);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// DELETE an author
app.delete('/authors/:id', async (req, res) => {
    const authorId = Number(req.params.id);

    if (!Number.isInteger(authorId) || authorId <= 0) {
        return res.status(400).json({
            error: 'Invalid author id'
        });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);

        const request = connection.request();
        request.input('id', sql.Int, authorId);

        const result = await request.query(
            'DELETE FROM Author WHERE AuthorID = @id'
        );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                error: 'Not found'
            });
        }

        res.status(204).send();

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });

    } finally {
        if (connection) await connection.close();
    }
});

// GET all books
app.get('/books', async (req, res) => {
    const { title } = req.query;
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';
        if (title) {
            query += " WHERE Title LIKE '%' + @title + '%'";
            request.input('title', sql.VarChar(200), title);
        }
        const result = await request.query(query);
        res.status(200).json(result.recordset);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    } finally {
        if (connection) await connection.close();
    }
});

// GET one book by ISBN
app.get('/books/:isbn', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), req.params.isbn);
        const result = await request.query(
            'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
        );
        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

// POST a new book and its author, in one transaction
app.post('/books', async (req, res) => {
    const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;
    let connection;
    let transaction;
    try {
        connection = await sql.connect(dbConfig);
        transaction = new sql.Transaction(connection);
        await transaction.begin();

        const bookRequest = transaction.request();
        bookRequest.input('isbn', sql.Char(10), isbn);
        bookRequest.input('title', sql.VarChar(200), title);
        bookRequest.input('yearPublish', sql.Char(4), yearPublish);
        bookRequest.input('publisherId', sql.SmallInt, publisherId);
        bookRequest.input('bookCat', sql.Char(2), bookCat);
        const bookResult = await bookRequest.query(
            'INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat) ' +
            'OUTPUT INSERTED.* VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)'
        );

        const authorRequest = transaction.request();
        authorRequest.input('isbn', sql.Char(10), isbn);
        authorRequest.input('authorId', sql.SmallInt, authorId);
        await authorRequest.query(
            'INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)'
        );

        await transaction.commit();
        res.status(201).json(bookResult.recordset[0]);
    } catch (err) {
        console.error(err);
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

// GET one copy of a book
app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), req.params.isbn);
        request.input('copyNo', sql.TinyInt, req.params.copyNo);
        const result = await request.query(
            'SELECT ISBN, CopyNo, RentalRate, Status FROM BookCopy ' +
            'WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );
        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

// PUT: change one copy's rental rate
app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), req.params.isbn);
        request.input('copyNo', sql.TinyInt, req.params.copyNo);
        request.input('rentalRate', sql.SmallMoney, req.body.rentalRate);
        const result = await request.query(
            'UPDATE BookCopy SET RentalRate = @rentalRate OUTPUT INSERTED.* ' +
            'WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.sta
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

// DELETE one copy of a book
app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), req.params.isbn);
        request.input('copyNo', sql.TinyInt, req.params.copyNo);
        const result = await request.query(
            'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );
        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    } finally {
        if (connection) await connection.close();
    }
});

// Helper 1: Check whether a copy exists and is available (Status 'D')
async function checkAvailable(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query('SELECT Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
        if (result.recordset.length === 0) return null;
        return result.recordset[0].Status === 'D';
    } finally {
        if (connection) await connection.close();
    }
}

// Helper 2: Mark the copy as rented (Status 'M')
async function markRented(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query("UPDATE BookCopy SET Status = 'M' WHERE ISBN = @isbn AND CopyNo = @copyNo");
    } finally {
        if (connection) await connection.close();
    }
}

// Helper 3: Mark the copy as returned / free (Status 'D')
async function markReturned(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .input('copyNo', sql.TinyInt, copyNo)
            .query("UPDATE BookCopy SET Status = 'D' WHERE ISBN = @isbn AND CopyNo = @copyNo");
    } finally {
        if (connection) await connection.close();
    }
}

// PUT: Rent a copy of a book
app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {
    const { error, value } = copySchema.validate(req.params);
    if (error) return res.status(400).json({ error: error.details[0].message });
    const isbn = value.isbn;
    const copyNo = value.copyNo;
    try {
        const available = await checkAvailable(isbn, copyNo);
        if (available === null) return res.status(404).json({ error: 'Not found' });
        if (available === false) return res.status(409).json({ error: 'Copy is already rented' });
        await markRented(isbn, copyNo);
        res.status(200).json({ ISBN: isbn, copyNo: copyNo, Status: 'M' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT: Return a rented copy of a book
app.put('/books/:isbn/copies/:copyNo/return', async (req, res) => {
    const { error, value } = copySchema.validate(req.params);
    if (error) return res.status(400).json({ error: error.details[0].message });
    try {
        const available = await checkAvailable(value.isbn, value.copyNo);
        if (available === null) return res.status(404).json({ error: 'Not found' });
        if (available === true) return res.status(409).json({ error: 'Copy is not rented' });
        await markReturned(value.isbn, value.copyNo);
        res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'D' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Start server
app.listen(3000, () => {
    console.log('Listening on port 3000');
});