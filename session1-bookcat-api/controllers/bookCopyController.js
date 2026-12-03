const Joi = require('joi');
const bookCopyModel = require('../models/bookCopyModel');

const copySchema = Joi.object({
    isbn: Joi.string().length(10).required(),
    copyNo: Joi.number().integer().min(1).required()
});

const addCopySchema = Joi.object({
    copyNo: Joi.number().integer().min(1).required(),
    rentalRate: Joi.number().positive().required()
});

async function getCopy(req, res) {
    try {
        const copy = await bookCopyModel.getCopy(req.params.isbn, req.params.copyNo);
        if (!copy) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(copy);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function createCopy(req, res) {
    const isbn = req.params.isbn;
    if (!isbn || isbn.length !== 10) {
        return res.status(400).json({ error: 'Invalid ISBN' });
    }

    const { error, value } = addCopySchema.validate(req.body);
    if (error) {
        return res.status(400).json({ error: error.details[0].message });
    }

    try {
        const exists = await bookCopyModel.bookExists(isbn);
        if (!exists) {
            return res.status(404).json({ error: 'Not found' });
        }

        const created = await bookCopyModel.addCopy(isbn, value.copyNo, value.rentalRate);
        return res.status(201).json(created);
    } catch (err) {
        const sqlErrNum = err.number || err.originalError?.info?.number;
        if (sqlErrNum === 2627 || sqlErrNum === 2601) {
            return res.status(409).json({ error: 'Copy already exists' });
        }
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
    }
}

async function updateRate(req, res) {
    try {
        const updated = await bookCopyModel.updateRate(
            req.params.isbn,
            req.params.copyNo,
            req.body.rentalRate
        );
        if (!updated) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(200).json(updated);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function deleteCopy(req, res) {
    try {
        const deleted = await bookCopyModel.deleteCopy(req.params.isbn, req.params.copyNo);
        if (!deleted) {
            return res.status(404).json({ error: 'Not found' });
        }
        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function rentCopy(req, res) {
    const { error, value } = copySchema.validate(req.params);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const isbn = value.isbn;
    const copyNo = value.copyNo;

    try {
        const available = await bookCopyModel.checkAvailable(isbn, copyNo);
        if (available === null) return res.status(404).json({ error: 'Not found' });
        if (available === false) return res.status(409).json({ error: 'Copy is already rented' });

        await bookCopyModel.markRented(isbn, copyNo);
        res.status(200).json({ ISBN: isbn, copyNo: copyNo, Status: 'M' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

async function returnCopy(req, res) {
    const { error, value } = copySchema.validate(req.params);
    if (error) return res.status(400).json({ error: error.details[0].message });

    try {
        const available = await bookCopyModel.checkAvailable(value.isbn, value.copyNo);
        if (available === null) return res.status(404).json({ error: 'Not found' });
        if (available === true) return res.status(409).json({ error: 'Copy is not rented' });

        await bookCopyModel.markReturned(value.isbn, value.copyNo);
        res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'D' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
}

module.exports = {
    getCopy,
    createCopy,
    updateRate,
    deleteCopy,
    rentCopy,
    returnCopy
};