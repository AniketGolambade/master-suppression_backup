const MasterSuppressionExportLog = require('../models/MasterSuppressionExportLog');

async function addMasterSuppressionExportLog(srNo, createdDate, endDate, clientId, listId, segmentIds, masterSuppressionListId, listStatus, ongageRequest, ongageResponse, status, fileName) {
    try {
        const logEntry = await MasterSuppressionExportLog.create({
            srNo,
            created_date: createdDate,
            end_date: endDate,
            client_id: clientId,
            list_id: listId,
            segment_ids: segmentIds,
            Master_suppression_list_id: masterSuppressionListId,
            list_status: listStatus,
            ongage_request: ongageRequest,
            ongage_response: ongageResponse,
            status,
            file_name: fileName
        });

        return logEntry;
    } catch (error) {
        throw new Error(`Failed to add export log entry: ${error.message}`);
    }
}

module.exports = addMasterSuppressionExportLog;
