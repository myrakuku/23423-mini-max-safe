

    document.addEventListener("DOMContentLoaded", function() {
    const apiKey = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJHcm91cE5hbWUiOiJKb2hubnkgTGVlIiwiVXNlck5hbWUiOiJKb2hubnkgTGVlIiwiQWNjb3VudCI6IiIsIlN1YmplY3RJRCI6IjE5Nzc2MTkzNzg1MDEzMjkyMzYiLCJQaG9uZSI6IiIsIkdyb3VwSUQiOiIxOTc3NjE5Mzc4NDk3MTMwODM2IiwiUGFnZU5hbWUiOiIiLCJNYWlsIjoiam9obm55bGVlY2hldWt5YW5AZ21haWwuY29tIiwiQ3JlYXRlVGltZSI6IjIwMjUtMTAtMzEgMDk6NTI6MDIiLCJUb2tlblR5cGUiOjEsImlzcyI6Im1pbmltYXgifQ.Fqhu2-miIUrzYMHiaTKb6FQY9YLrOT2SO5Z1ys6Y2C33yx6u5gxMYeczMjPz4vzl10P0rPDRYJcw3bqT33OSuke0JrIIrKm5bshigHmMK44lrxH9HbEBM11TYnaIJXN7TjQuh-EPZT6TKki36yqTyBMQhYFJ16-KlcLFuXv3eB8u88qUZdsD3QYR8VFEynHIuKkxEywmnaSjjJejz60lMy6ETsR26BJ9duGolY7Soxg3AEJO8kqMnpPhEmSMXiCLormZYEek3-t-8FiexOLqXbpz2FdJFig4IlNgkUFK3BpQ6JQA6vN69AP7eY5QDMsrQiLwMLg1CmeNeQBbfrakSg';  // 替換為您的 API 密鑰

    document.getElementById('generate-btn').addEventListener('click', async () => {

        const prompt = document.getElementById('prompt').value;
        const duration = 6;
        const model = document.getElementById('model').value;
        const image_url = OSSfullLink; // url from above ''
        const statusElement_notice = document.getElementById('status_notice');
        const statusElement_process = document.getElementById('status_process');
        const statusElement_success = document.getElementById('status_success');
        const statusElement_fail = document.getElementById('status_fail');
        const taskIdElement = document.getElementById('task-id');
        const loaderElement = document.getElementById('loader');

        const generateBtn = document.getElementById('generate-btn');
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generating...';
                

        
        try {
            const createResponse = await fetch('/api/proxy-generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                    // 注意：这里不再需要 Authorization
                },
                body: JSON.stringify({
                    model: model,
                    prompt: prompt,
                    subject_reference: [
                        {
                            type: "character",
                            image: [image_url]
                        }
                    ]
                })
            });

            const createData = await createResponse.json();
            
            if (createData.base_resp.status_code === 0) {
                const taskId = createData.task_id;
                statusElement_notice.textContent = 'The generation process will take around 5 minutes. Please do not leave this page.';
                taskIdElement.textContent = taskId;
                checkStatus(taskId);
            } else {
                statusElement_fail.textContent = 'Error: ' + createData.base_resp.status_msg;
                generateBtn.disabled = false; 
                generateBtn.innerHTML = 'Fail';
                downloadElement.style.display = 'none';
            }
        } catch (error) {
            console.error('An error occurred while generating the video:', error);
            statusElement_fail.textContent = 'Error: ' + error.message;
            generateBtn.disabled = false; 
            generateBtn.innerHTML = 'Fail';
            downloadElement.style.display = 'none';
        }
    });


    async function checkStatus(taskId) {
        const statusElement_process = document.getElementById('status_process');
        const statusElement_success = document.getElementById('status_success');
        const statusElement_fail = document.getElementById('status_fail');

        const interval = setInterval(async () => {
            try {
                const statusResponse = await fetch(`/api/proxy-status?task_id=${taskId}`);

                const statusData = await statusResponse.json();
                if (statusData.base_resp.status_code === 0) {
                    if (statusData.status === 'Success') {
                        clearInterval(interval);
                        const fileId = statusData.file_id;
                        statusElement_success.textContent = 'The video has been generated.';

                        
                        await getDownloadLink(fileId);
                    } else {
                        statusElement_process.textContent = 'Video Status: ' + statusData.status;
                    }
                } else {
                    clearInterval(interval);
                    statusElement_fail.textContent = 'Error: ' + statusData.base_resp.status_msg;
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
        const loaderElement = document.getElementById('loader');
        
        try {
            const downloadResponse = await fetch(`/api/proxy-retrieve?file_id=${fileId}`);

            const downloadData = await downloadResponse.json();
            const generateBtn = document.getElementById('generate-btn');
                    generateBtn.disabled = false; 
                    generateBtn.innerHTML = 'Generated.';
            
            if (downloadData.base_resp.status_code === 0) {
                const downloadUrl = downloadData.file.download_url;
                downloadElement.href = downloadUrl;
                downloadElement.textContent = 'Dowload Video';
                downloadElement.style.display = 'inline'; 
                downloadUrlElement.textContent = downloadUrl; 
            } else {
                console.error('Failed to retrieve download link:', downloadData.base_resp.status_msg);
            }
        } catch (error) {
            console.error('Download link request failed.:', error);
        }
    } 
});