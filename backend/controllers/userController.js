const User = require('../models/User');

exports.getProfile = async (req, res) => {
    try {

        const user = await User.findOne().select('-password');

        return res.json(user);

    } catch (err) {

        return res.status(500).json({
            message: err.message
        });
    }
}

exports.updateProfile = async (req, res) => {
    try {
        const { name, bio, avatar } = req.body;
        const user = await User.findByIdAndUpdate(req.user.id, { name, bio, avatar }, { new: true }).select('-password -refreshToken');
        res.json({ user });
    } catch (err) {
        res.status(400).json({ message: 'Error updating profile' });
    }
};