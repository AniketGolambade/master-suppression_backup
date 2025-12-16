const jwt = require('jsonwebtoken');
const { User } = require('../models/User');

const authenticateJWT = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
        if (err) {
            return res.status(403).json({ success: false, error: 'Token is not valid' });
        }

        try {
            const user = await User.findByPk(decoded.userId);
            if (!user) {
                return res.status(404).json({ success: false, error: 'User not found' });
            }

            req.user = user;
            next();
        } catch (error) {
            console.error('Error authenticating user:', error);
            res.status(500).json({ success: false, error: 'Failed to authenticate token' });
        }
    });
};

module.exports = authenticateJWT;
