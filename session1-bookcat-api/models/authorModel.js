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

async function getAllAuthors() {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .query('SELECT AuthorID, Name FROM Author');
        return result.recordset;
    } finally {
        if (connection) await connection.close();
    }
}

async function getAuthorById(authorId) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.Int, authorId);
        const result = await request.query(
            'SELECT AuthorID, Name FROM Author WHERE AuthorID = @id'
        );
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function createAuthor(id, name) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', id);
        request.input('name', name);
        const result = await request.query(
            'INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)'
        );
        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}

async function updateAuthor(authorId, name) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.Int, authorId);
        request.input('name', name);
        const result = await request.query(
            'UPDATE Author SET Name = @name OUTPUT INSERTED.* WHERE AuthorID = @id'
        );
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function deleteAuthor(authorId) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.Int, authorId);
        const result = await request.query(
            'DELETE FROM Author WHERE AuthorID = @id'
        );
        return result.rowsAffected[0] > 0;
    } finally {
        if (connection) await connection.close();
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor
};