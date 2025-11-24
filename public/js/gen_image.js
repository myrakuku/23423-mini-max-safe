        let generatedImageUrl = '';
        
        document.addEventListener("DOMContentLoaded", function() {

            document.getElementById('generate-image-btn').addEventListener('click', async () => {
                
                const model = document.getElementById('image_model').value;
                const prompt = document.getElementById('image_prompt').value;
                const ratio = document.getElementById('image_ratio').value;
                
                if (!prompt.trim()) {
                    showStatus('fail', 'Please enter a prompt description.');
                    return;
                }

                const generateBtn = document.getElementById('generate-image-btn');
                generateBtn.disabled = true;
                generateBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generating...';

                
                try {
                    showStatus('process', 'Generating image... The generation process will take an minutes. Please do not leave this page.');

                    const result = await generateImage({
                        model: model,
                        prompt: prompt,
                        aspect_ratio: ratio,
                        response_format: "url",
                        n: 1
                    });
                    
 
                    if (result.base_resp.status_code === 0 && result.data.image_urls && result.data.image_urls.length > 0) {
                        document.getElementById('image-task-id').textContent = result.id;
                        showStatus('success', 'Image generated successfully!');
                        displayGeneratedImage(result.data.image_urls[0]);
                        generateBtn.disabled = false; 
                        generateBtn.innerHTML = 'Generated';
                    } else {
                        
                        throw new Error(result.base_resp.status_msg || 'Image generation failed');
                    }
                    
                } catch (error) {
                    console.error('Image generation failed:', error);
                    showStatus('fail', 'Error: ' + error.message);
                    generateBtn.disabled = false; 
                    generateBtn.innerHTML = 'Fail';
                    
                    const downloadElement = document.getElementById('download-image-btn');
                    if(downloadElement) downloadElement.style.display = 'none';
                }
            });
            
           
            function showStatus(type, message) {
                const element = document.getElementById(`image_status_${type}`);
                element.textContent = message;
                element.classList.remove('hidden');
            }
            
            function displayGeneratedImage(imageUrl) {
                const imageElement = document.getElementById('image-gen');
                const downloadBtn = document.getElementById('download-image-btn');
                const resultContainer = document.getElementById('image-result-container');
               
                imageElement.src = imageUrl;
                imageElement.style.display = 'block';
                
                downloadBtn.href = imageUrl;
                downloadBtn.download = 'generated-image.jpg';
                downloadBtn.classList.remove('hidden');               
                
                resultContainer.classList.remove('hidden');
                generatedImageUrl = imageUrl
            }
            
            
            async function generateImage(params) {
                try {
                    const response = await fetch('/api/proxy-image-generation', {
                        method: 'POST', 
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(params)
                    });


                    if (!response.ok) {
                        const errorData = await response.json().catch(() => ({})); 
                        const errorMessage = errorData.base_resp ? errorData.base_resp.status_msg : `HTTP error! status: ${response.status}`;
                        throw new Error(errorMessage);
                    }
                    
                    const data = await response.json();
                    return data;
                    
                } catch (error) {
                    console.error('API call failed:', error);
                    throw error; 
                }
            }
        });
