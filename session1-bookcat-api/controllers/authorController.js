const authorModel = require('../models/authorModel');

async function getAllAuthors(req, res) {
    try {
        const authors = await authorModel.getAllAuthors();
        res.status(200).json(authors);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function getAuthorById(req, res) {
    const authorId = Number(req.params.id);

    if (!Number.isInteger(authorId) || authorId <= 0) {
        return res.status(400).json({
            error: 'Invalid author id'
        });
    }

    try {
        const author = await authorModel.getAuthorById(authorId);
        if (!author) {
            return res.status(404).json({
                error: 'Not found'
            });
        }
        res.status(200).json(author);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function createAuthor(req, res) {
    try {
        const created = await authorModel.createAuthor(req.body.id, req.body.name);
        res.status(201).json(created);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function updateAuthor(req, res) {
    try {
        const updated = await authorModel.updateAuthor(Number(req.params.id), req.body.name);
        if (!updated) {
            return res.status(404).json({
                error: 'Not found'
            });
        }
        res.status(200).json(updated);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

async function deleteAuthor(req, res) {
    const authorId = Number(req.params.id);

    if (!Number.isInteger(authorId) || authorId <= 0) {
        return res.status(400).json({
            error: 'Invalid author id'
        });
    }

    try {
        const deleted = await authorModel.deleteAuthor(authorId);
        if (!deleted) {
            return res.status(404).json({
                error: 'Not found'
            });
        }
        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
}

module.exports = {
    getAllAuthors,
    getAuthorById,
    createAuthor,
    updateAuthor,
    deleteAuthor
};