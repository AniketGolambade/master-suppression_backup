const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const MasterSuppressionExportLog = sequelize.define('MasterSuppressionExportLog', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    createdDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    endDate: {
        type: DataTypes.DATE,
        allowNull: false
    },
    clientId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    listId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    segmentIds: {
        type: DataTypes.STRING,
        allowNull: false,
        get() {
            const value = this.getDataValue('segmentIds');
            return value ? value.split(',').map(Number) : [];
        },
        set(val) {
            this.setDataValue('segmentIds', Array.isArray(val) ? val.join(',') : val);
        }
    },
    masterSuppressionListId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    listStatus: {
        type: DataTypes.STRING,
        allowNull: false
    },
    ongageRequest: {
        type: DataTypes.JSON,
        allowNull: false
    },
    ongageResponse: {
        type: DataTypes.JSON,
        allowNull: false
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false
    },
    fileName: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    tableName: 'tbl_master_suppression_export_log',
    timestamps: false
});

module.exports = MasterSuppressionExportLog;
