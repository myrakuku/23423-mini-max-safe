
        document.getElementById('check-status-btn').addEventListener('click', async () => {

            const taskId = document.getElementById('task-id').value;
            const statusElement_process = document.getElementById('status_process');
            const statusElement_success = document.getElementById('status_success');
            const statusElement_fail = document.getElementById('status_fail');
            const loaderElement = document.getElementById('loader');
            const downloadElement = document.getElementById('download-btn');

            const generateBtn = document.getElementById('check-status-btn');
            generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Requesting...';
                
            
            try {
                const statusResponse = await fetch(`/api/proxy-status?task_id=${taskId}`);

                const statusData = await statusResponse.json();
                
                if (statusData.base_resp && statusData.base_resp.status_code === 0) {
                    if (statusData.status === 'Success') {
                        const fileId = statusData.file_id;
                        statusElement_success.textContent = 'Success & Complete!';
                        statusElement_fail.innerHTML = '';
                        
                        await getDownloadLink(fileId);
                    } else {
                        statusElement_process.textContent = 'Video Status: ' + statusData.status;
                    }
                } else {
                    const errMsg = statusData.base_resp ? statusData.base_resp.status_msg : 'Unknown Error';
                    statusElement_fail.textContent = 'Error: ' + errMsg;
                    generateBtn.innerHTML = 'Fail';
                    statusElement_success.innerHTML = '';
                    downloadElement.style.display = 'none';
                }
            } catch (error) {
                console.error('An error occurred while querying the status.', error);
                statusElement_fail.textContent = 'Error from querying: ' + error.message;
                generateBtn.innerHTML = 'Fail';
                statusElement_success.innerHTML = '';
                downloadElement.style.display = 'none';
            }
        }); 


        async function getDownloadLink(fileId) {
            const downloadElement = document.getElementById('download-btn');
            const loaderElement = document.getElementById('loader');
            
            try {
                const downloadResponse = await fetch(`/api/proxy-retrieve?file_id=${fileId}`);

                const downloadData = await downloadResponse.json();
                const generateBtn = document.getElementById('check-status-btn');
                generateBtn.innerHTML = 'Generated';


                if (downloadData.base_resp && downloadData.base_resp.status_code === 0) {
                    const downloadUrl = downloadData.file.download_url;
                    downloadElement.href = downloadUrl;
                    downloadElement.textContent = 'Download Video';
                    downloadElement.style.display = 'inline'; 
                } else {
                    const errMsg = downloadData.base_resp ? downloadData.base_resp.status_msg : 'Server Error';
                    console.error('An error occurred while retrieving the download link.', errMsg);
                }
            } catch (error) {
                console.error('Error from retrieving', error);
            }

        }
