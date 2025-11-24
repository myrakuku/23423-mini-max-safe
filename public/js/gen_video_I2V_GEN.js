document.addEventListener("DOMContentLoaded", function() {

    document.getElementById('generate-btn').addEventListener('click', async () => {

        const prompt = document.getElementById('prompt').value;
        const duration = 6; 
        const model = document.getElementById('model').value;
        const resolution = document.getElementById('resolution').value;
        const image_url = generatedImageUrl;

        const statusElement_notice = document.getElementById('status_notice');
        const statusElement_fail = document.getElementById('status_fail');
        const taskIdElement = document.getElementById('task-id');
        const downloadElement = document.getElementById('download-btn');

        const generateBtn = document.getElementById('generate-btn');
        generateBtn.disabled = true;
        generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generating...';
                
        try {
            const createResponse = await fetch('/api/proxy-generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    prompt: prompt,
                    first_frame_image: image_url,
                    model: model,
                    duration: duration, 
                    resolution: resolution
                })
            });

            const createData = await createResponse.json();
            
            if (createData.base_resp && createData.base_resp.status_code === 0) {
                const taskId = createData.task_id;
                statusElement_notice.textContent = 'The generation process will take around 5 minutes. Please do not leave this page.';
                taskIdElement.textContent = taskId;
                checkStatus(taskId);
            } else {
                const msg = createData.base_resp ? createData.base_resp.status_msg : 'Unknown Server Error';
                statusElement_fail.textContent = 'Error: ' + msg;
                resetBtnState(generateBtn, 'Fail');
            }
        } catch (error) {
            console.error('An error occurred while generating the video:', error);
            statusElement_fail.textContent = 'Error: ' + error.message;
            resetBtnState(generateBtn, 'Fail');
        }
    });

    function resetBtnState(btn, text) {
        btn.disabled = false;
        btn.innerHTML = text;
        const downloadElement = document.getElementById('download-btn');
        if(downloadElement) downloadElement.style.display = 'none';
    }

    async function checkStatus(taskId) {
        const statusElement_process = document.getElementById('status_process');
        const statusElement_success = document.getElementById('status_success');
        const statusElement_fail = document.getElementById('status_fail');

        const interval = setInterval(async () => {
            try {
                const statusResponse = await fetch(`/api/proxy-status?task_id=${taskId}`);

                const statusData = await statusResponse.json();
                
                if (statusData.base_resp && statusData.base_resp.status_code === 0) {
                    if (statusData.status === 'Success') {
                        clearInterval(interval);
                        const fileId = statusData.file_id;
                        statusElement_success.textContent = 'The video has been generated.';

                        await getDownloadLink(fileId);
                    } else if (statusData.status === 'Fail') { 
                         clearInterval(interval);
                         statusElement_fail.textContent = 'Generation Failed on Server Side.';
                         resetBtnState(document.getElementById('generate-btn'), 'Fail');
                    } else {
                        statusElement_process.textContent = 'Video Status: ' + statusData.status;
                    }
                } else {
                    clearInterval(interval);
                    const msg = statusData.base_resp ? statusData.base_resp.status_msg : 'Error';
                    statusElement_fail.textContent = 'Error: ' + msg;
                }
            } catch (error) {
                clearInterval(interval);
                console.error('An error occurred while querying the status:', error);
                statusElement_fail.textContent = 'Error: ' + error.message;
            }
        }, 5000); 
    }


    async function getDownloadLink(fileId) {
        const downloadElement = document.getElementById('download-btn');
        const downloadUrlElement = document.getElementById('download-url');
        const generateBtn = document.getElementById('generate-btn');
        
        try {
            const downloadResponse = await fetch(`/api/proxy-retrieve?file_id=${fileId}`);

            const downloadData = await downloadResponse.json();
            
            generateBtn.disabled = false; 
            generateBtn.innerHTML = 'Generated.';
            
            if (downloadData.base_resp && downloadData.base_resp.status_code === 0) {
                const downloadUrl = downloadData.file.download_url;
                downloadElement.href = downloadUrl;
                downloadElement.textContent = 'Download Video';
                downloadElement.style.display = 'inline'; 
                if(downloadUrlElement) downloadUrlElement.textContent = downloadUrl; 
            } else {
                console.error('Failed to retrieve download link:', downloadData.base_resp.status_msg);
            }
        } catch (error) {
            console.error('Download link request failed.:', error);
        }
    } 
});
