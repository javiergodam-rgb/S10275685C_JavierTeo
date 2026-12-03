const sql = require('mssql');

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

async function getAllBooks(title) {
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
        return result.recordset;
    } finally {
        if (connection) await connection.close();
    }
}

async function getBookByIsbn(isbn) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        const result = await request.query(
            'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
        );
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function createBookWithAuthor({ isbn, title, yearPublish, publisherId, bookCat, authorId }) {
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
        return bookResult.recordset[0];
    } catch (err) {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }
        throw err;
    } finally {
        if (connection) await connection.close();
    }
}

module.exports = {
    getAllBooks,
    getBookByIsbn,
    createBookWithAuthor
};