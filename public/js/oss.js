
    let OSSfullLink = '';
        const state = {
            ossClient: null,
            uploadedUrls: [],
            connectionStatus: 'offline',
            autoConnected: false,
            backendUrl: 'http://localhost:3000'
        };

        async function getSignedUrl(client, objectName, expires = 3600) {
            try {
                const signedUrl = client.signatureUrl(objectName, {
                    expires: expires,
                    method: 'GET'
                });
                return signedUrl;
            } catch (error) {
                console.error('Error generating signed URL:', error);
                return client.generateObjectUrl(objectName);
            }
        }

        // Update connection status
        function updateConnectionStatus(status, message) {
            state.connectionStatus = status;
            
            const indicator = document.getElementById('statusIndicator');
            const statusText = document.getElementById('statusText');
            
            // Update indicator classes
            indicator.className = 'status-indicator';
            if (status === 'offline') indicator.classList.add('offline');
            if (status === 'connecting') indicator.classList.add('connecting');
            if (status === 'online') indicator.classList.add('online');
            
            statusText.textContent = message;
            
            console.log(`Connection Status: ${status} - ${message}`);
        }

        // Show status message
        function showStatus(message, type = 'info') {
            const statusDiv = document.getElementById('status');
            statusDiv.innerHTML = `<div class="status ${type}">${message}</div>`;
            console.log(`[${type.toUpperCase()}] ${message}`);
        }

        // Update progress bar
        function updateProgress(percent) {
            const progressBar = document.getElementById('progressBar');
            const progressContainer = document.getElementById('progressContainer');
            progressBar.style.width = percent + '%';
            progressContainer.style.display = percent > 0 ? 'block' : 'none';
        }

        // Copy URL to clipboard
        function copyToClipboard(text) {
            navigator.clipboard.writeText(text).then(function() {
                showStatus('URL copied to clipboard!', 'success');
            }).catch(function(err) {
                console.error('Could not copy text: ', err);
                showStatus('Failed to copy URL', 'error');
            });
        }

        // Test connection to backend
        async function testConnection() {
            try {
                const response = await fetch(`${state.backendUrl}/health`);
                return response.ok;
            } catch (error) {
                return false;
            }
        }

        // Automatically get OSS token
        async function getOSSToken() {
            try {
                const response = await fetch(`${state.backendUrl}/api/oss-token`);
                
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                const credentials = await response.json();
                
                // Check for error response
                if (credentials.error) {
                    throw new Error(credentials.error + (credentials.message ? ': ' + credentials.message : ''));
                }

                console.log('OSS token automatically retrieved successfully');
                return credentials;

            } catch (error) {
                console.error('Failed to get OSS token:', error);
                throw error;
            }
        }

        // Get OSS client (auto-connect)
        async function getOSSClient() {
            // Return existing client if already connected
            if (state.ossClient && state.connectionStatus === 'online') {
                return state.ossClient;
            }

            updateConnectionStatus('connecting', 'Connecting to OSS service...');
            
            try {
                const credentials = await getOSSToken();
                
                state.ossClient = new OSS({
                    region: credentials.region,
                    accessKeyId: credentials.accessKeyId,
                    accessKeySecret: credentials.accessKeySecret,
                    bucket: credentials.bucket,
                    secure: true,
                    cname: false,
                    timeout: 60000
                });

                updateConnectionStatus('online', 'Connected to OSS service');
                state.autoConnected = true;
                
                return state.ossClient;

            } catch (error) {
                updateConnectionStatus('offline', `OSS connection failed: ${error.message}`);
                throw error;
            }
        }

        // Auto connection initialization
        async function initializeAutoConnect() {
            updateConnectionStatus('connecting', 'Connecting to backend service...');
            
            try {
                // Test backend connection
                const isConnected = await testConnection();
                
                if (isConnected) {
                    updateConnectionStatus('online', 'Connected');
                } else {
                    updateConnectionStatus('offline', 'Connection failed. Please check if the backend service is running.');
                }
            } catch (error) {
                updateConnectionStatus('offline', 'Connection failed: ' + error.message);
            }
        }

        // Setup drag and drop functionality
        function setupDragAndDrop() {
            const uploadArea = document.getElementById('uploadArea');
            const fileInput = document.getElementById('fileInput');
            
            uploadArea.addEventListener('dragover', function(e) {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });
            
            uploadArea.addEventListener('dragleave', function(e) {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
            });
            
            uploadArea.addEventListener('drop', function(e) {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    fileInput.files = files;
                    handleAutoUpload();
                }
            });
            
            // Also trigger on file input change
            fileInput.addEventListener('change', handleAutoUpload);
        }

        // Handle automatic upload preparation
        async function handleAutoUpload() {
            const files = document.getElementById('fileInput').files;
            
            if (!files || files.length === 0) return;

            const uploadBtn = document.getElementById('uploadBtn');
            uploadBtn.disabled = true;
            uploadBtn.textContent = 'Preparing upload...';

            try {
                showStatus('Automatically connecting to OSS service...', 'info');
                
                // Automatically get OSS client
                const client = await getOSSClient();
                
                // Enable upload button
                uploadBtn.disabled = false;
                uploadBtn.textContent = `Upload ${files.length} file(s)`;
                
            } catch (error) {
                showStatus(`Auto-connection failed: ${error.message}`, 'error');
                setTimeout(() => {
                    uploadBtn.disabled = false;
                    uploadBtn.textContent = 'Start Upload';
                }, 2000);
            }
        }

        // Handle file upload
        async function handleUpload() {
            const files = document.getElementById('fileInput').files;
            
            if (!files || files.length === 0) {
                showStatus('Please select files first', 'error');
                return;
            }

            const uploadBtn = document.getElementById('uploadBtn');
            uploadBtn.disabled = true;

            try {
                // Automatically get client
                const client = await getOSSClient();
                
                let successCount = 0;
                const totalFiles = files.length;

                uploadBtn.textContent = `Uploading... (0/${totalFiles})`;
                
                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    const progress = ((i / totalFiles) * 100).toFixed(1);
                    updateProgress(progress);
                    
                    showStatus(`Uploading file ${i + 1}/${totalFiles}: ${file.name}`, 'info');

                    // Generate secure filename
                    const fileExtension = file.name.split('.').pop() || 'file';
                    const safeFileName = `uploads/${Date.now()}_${i}_${Math.random().toString(36).substring(2)}.${fileExtension}`;
                    
                    try {
                        const result = await client.put(safeFileName, file, {
                            headers: {
                                'Content-Type': file.type || 'application/octet-stream'
                            }
                        });

                        let fullUrl = await getSignedUrl(client, safeFileName, 3600);
                        
                        console.log('Generated signed URL:', fullUrl);

                        state.uploadedUrls.push({
                            fileName: file.name,
                            fullUrl: fullUrl,
                            uploadTime: new Date().toLocaleString(),
                            objectName: safeFileName
                        });
                        successCount++;
                        
                        uploadBtn.textContent = `Uploading... (${successCount}/${totalFiles})`;

                        if (file.type.startsWith('image/')) {
                            const previewDiv = document.getElementById('preview');
                            const img = document.createElement('img');
                            img.src = URL.createObjectURL(file);
                            img.title = file.name;
                            previewDiv.appendChild(img);
                        }

                        showStatus(`✅ Upload successful: ${file.name}`, 'success');

                    } catch (fileError) {
                        console.error(`File ${file.name} upload failed:`, fileError);
                        showStatus(`❌ Upload failed: ${file.name} - ${fileError.message}`, 'error');
                    }
                }

                updateProgress(100);
                showStatus(`Upload completed: ${successCount}/${totalFiles} file(s) successful`, 
                          successCount === totalFiles ? 'success' : 'warning');

                // Show uploaded URLs with copy functionality
                if (state.uploadedUrls.length > 0) {
                    const urlsDiv = document.getElementById('urls');

                    urlsDiv.innerHTML = `
                        <h3>Uploaded File URLs (with signature parameters):</h3>
                        <div style="background: #e8f5e8; padding: 10px; border-radius: 5px; margin-bottom: 15px;">
                            <strong>Successfully uploaded ${successCount} file(s)</strong>
                        </div>
                    `;

                    state.uploadedUrls.forEach(item => {
                        OSSfullLink = item.fullUrl;
                    });
                }
                
                // Reset button state
                setTimeout(() => {
                    uploadBtn.disabled = false;
                    uploadBtn.textContent = 'Start Upload';
                    updateProgress(0);
                }, 3000);

            } catch (error) {
                console.error('Upload process error:', error);
                showStatus(`Upload failed: ${error.message}`, 'error');
                uploadBtn.disabled = false;
                uploadBtn.textContent = 'Start Upload';
            }
        }

        // Test URL functionality
        function testUrl(url) {
            showStatus(`Testing URL access...`, 'info');
            
            // Create a temporary image to test if URL is accessible
            const img = new Image();
            img.onload = function() {
                showStatus(`✅ URL test successful: File is accessible`, 'success');
            };
            
            img.onerror = function() {
                showStatus(`❌ URL test failed: File cannot be accessed`, 'error');
            };
            
            img.src = url + '&timestamp=' + new Date().getTime();
        }

        // Clear all selections and results
        function clearAll() {
            document.getElementById('fileInput').value = '';
            document.getElementById('preview').innerHTML = '';
            document.getElementById('urls').innerHTML = '';
            document.getElementById('status').innerHTML = '';
            updateProgress(0);
            state.uploadedUrls.length = 0;
        }

        // Initialize and setup event listeners
        document.addEventListener('DOMContentLoaded', function() {
            initializeAutoConnect();
            setupDragAndDrop();
            
            // Setup button event listeners
            document.getElementById('uploadBtn').addEventListener('click', handleUpload);
            document.getElementById('clearBtn').addEventListener('click', clearAll);
        });
