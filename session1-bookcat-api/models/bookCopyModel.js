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

async function getCopy(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.TinyInt, copyNo);
        const result = await request.query(
            'SELECT ISBN, CopyNo, RentalRate, Status FROM BookCopy ' +
            'WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function bookExists(isbn) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .input('isbn', sql.Char(10), isbn)
            .query('SELECT ISBN FROM Book WHERE ISBN = @isbn');
        return result.recordset.length > 0;
    } finally {
        if (connection) await connection.close();
    }
}

async function addCopy(isbn, copyNo, rentalRate) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.TinyInt, copyNo);
        request.input('rentalRate', sql.SmallMoney, rentalRate);
        const result = await request.query(
            "INSERT INTO BookCopy (ISBN, CopyNo, RentalRate, Status, DateIn) " +
            "OUTPUT INSERTED.* VALUES (@isbn, @copyNo, @rentalRate, 'D', GETDATE())"
        );
        return result.recordset[0];
    } finally {
        if (connection) await connection.close();
    }
}

async function updateRate(isbn, copyNo, rentalRate) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.TinyInt, copyNo);
        request.input('rentalRate', sql.SmallMoney, rentalRate);
        const result = await request.query(
            'UPDATE BookCopy SET RentalRate = @rentalRate OUTPUT INSERTED.* ' +
            'WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );
        return result.recordset[0] || null;
    } finally {
        if (connection) await connection.close();
    }
}

async function deleteCopy(isbn, copyNo) {
    let connection;
    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('isbn', sql.Char(10), isbn);
        request.input('copyNo', sql.TinyInt, copyNo);
        const result = await request.query(
            'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
        );
        return result.rowsAffected[0] > 0;
    } finally {
        if (connection) await connection.close();
    }
}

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

module.exports = {
    getCopy,
    bookExists,
    addCopy,
    updateRate,
    deleteCopy,
    checkAvailable,
    markRented,
    markReturned
};