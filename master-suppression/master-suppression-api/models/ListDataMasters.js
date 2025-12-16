const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ListDataMasters = sequelize.define('ListDataMasters', {
    clientId: {
        type: DataTypes.INTEGER, // Adjusted to INTEGER if clientId is numeric
        allowNull: true
    },
    listId: {
        type: DataTypes.INTEGER,
        allowNull: false // Assuming listId cannot be null
    },
    segmentIds: {
        type: DataTypes.STRING, // Adjusted to STRING if segmentIds is a comma-separated string
        allowNull: true
    },
    masterSuppressionList: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    status: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    },
    deleted: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    createdDate: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    endDate: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null
    }
}, {
    tableName: 'tbl_list_masters',
    timestamps: false
});

module.exports = ListDataMasters;
