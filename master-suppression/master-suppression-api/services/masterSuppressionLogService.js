const { Sequelize } = require('sequelize');
const MasterSuppressionExportLog = require('../models/MasterSuppressionExportLog');

async function addMasterSuppressionExportLog(createdDate, endDate, clientId, listId, segmentIds, masterSuppressionListId, listStatus, ongageRequest, ongageResponse, status, fileName) {
    try {
        const result = await MasterSuppressionExportLog.create({
            createdDate,
            endDate,
            clientId,
            listId,
            segmentIds,
            masterSuppressionListId,
            listStatus,
            ongageRequest,
            ongageResponse,
            status,
            fileName
        });
        return result;
    } catch (err) {
        throw new Error(err);
    }
}

async function getMasterSuppressionLogs(clientId, startDate, endDate) {
  const whereClause = {};

  if (clientId) {
    whereClause.clientId = clientId;
  }
  
  if (startDate && endDate) {
    const startOfDay = new Date(startDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(endDate);
    endOfDay.setUTCHours(23, 59, 59, 999);
    whereClause.createdDate = {
      [Sequelize.Op.between]: [new Date(startOfDay), new Date(endOfDay)],
    };
  }else if (startDate) {
    const startOfDay = new Date(startDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(startDate);
    endOfDay.setUTCHours(23, 59, 59, 999);
    whereClause.createdDate = {
      [Sequelize.Op.between]: [startOfDay, endOfDay],
    };
  }else if(endDate){
    const startOfDay = new Date(endDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(endDate);
    endOfDay.setUTCHours(23, 59, 59, 999);
    whereClause.createdDate = {
      [Sequelize.Op.between]: [startOfDay, endOfDay],
    };
  }

  try {
    const logs = await MasterSuppressionExportLog.findAll({ 
      where: whereClause,
      order: [['createdDate', 'DESC']]
    });
    return logs;
  } catch (error) {
    throw new Error('Error fetching logs: ' + error.message);
  }
}


module.exports = {
    addMasterSuppressionExportLog,
    getMasterSuppressionLogs,
};
