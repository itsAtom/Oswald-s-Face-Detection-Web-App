

const API_URL = "https://oswald-face-detection-api.onrender.com";

// INPUT ELEMENTS
const imageInput = document.getElementById("imageInput");
const previewImage = document.getElementById("previewImage");
const uploadPlaceholder = document.getElementById("uploadPlaceholder");
const uploadArea = document.getElementById("uploadArea");
const imageActions = document.getElementById("imageActions");
const changeImageBtn = document.getElementById("changeImage");

// TABS
const uploadTab = document.getElementById("uploadTab");
const cameraTab = document.getElementById("cameraTab");
const uploadSection = document.getElementById("uploadSection");
const cameraSection = document.getElementById("cameraSection");

// CAMERA ELEMENTS
const cameraVideo = document.getElementById("cameraVideo");
const cameraCanvas = document.getElementById("cameraCanvas");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const startCameraBtn = document.getElementById("startCamera");
const captureImageBtn = document.getElementById("captureImage");
const retakeImageBtn = document.getElementById("retakeImage");

// DETECTION ELEMENTS
const detectBtn = document.getElementById("detectBtn");
const message = document.getElementById("message");

// RESULTS ELEMENTS
const emptyState = document.getElementById("emptyState");
const results = document.getElementById("results");
const resultImage = document.getElementById("resultImage");
const faceCount = document.getElementById("faceCount");
const detectionList = document.getElementById("detectionList");
const detectionTotal = document.getElementById("detectionTotal");
const resultStatus = document.getElementById("resultStatus");

// STATE
let selectedFile = null;
let cameraStream = null;


// INITIAL SETUP
cameraVideo.style.display = "none";


// DISPLAY SELECTED IMAGE
function showSelectedImage(file) {
    selectedFile = file;

    previewImage.src = URL.createObjectURL(file);
    previewImage.classList.remove("hidden");

    uploadPlaceholder.classList.add("hidden");
    uploadArea.classList.add("has-image");
    imageActions.classList.remove("hidden");

    detectBtn.disabled = false;
    message.textContent = "";

    clearPreviousResults();
}


// CLEAR SELECTED IMAGE
function clearSelectedImage() {
    selectedFile = null;

    previewImage.src = "";
    previewImage.classList.add("hidden");

    uploadPlaceholder.classList.remove("hidden");
    uploadArea.classList.remove("has-image");
    imageActions.classList.add("hidden");

    detectBtn.disabled = true;
    imageInput.value = "";
}


// CLEAR OLD RESULTS
function clearPreviousResults() {
    results.classList.add("hidden");
    emptyState.classList.remove("hidden");

    resultImage.src = "";
    faceCount.textContent = "0";
    detectionList.innerHTML = "";
    detectionTotal.textContent = "0 results";
    resultStatus.textContent = "WAITING";
}


// VALIDATE IMAGE
function validateImage(file) {
    if (!file) return false;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
        message.textContent = "Please select a JPG or PNG image.";
        return false;
    }

    if (file.size > 10 * 1024 * 1024) {
        message.textContent = "Image size must not exceed 10MB.";
        return false;
    }

    return true;
}


// IMAGE UPLOAD
imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (!file) return;

    if (validateImage(file)) {
        showSelectedImage(file);
    } else {
        imageInput.value = "";
    }
});


// CHANGE IMAGE BUTTON
changeImageBtn.addEventListener("click", () => {
    imageInput.click();
});


// DRAG AND DROP
uploadArea.addEventListener("dragover", (event) => {
    event.preventDefault();
    uploadArea.style.borderColor = "#B7F34A";
});

uploadArea.addEventListener("dragleave", () => {
    uploadArea.style.borderColor = "";
});

uploadArea.addEventListener("drop", (event) => {
    event.preventDefault();
    uploadArea.style.borderColor = "";

    const file = event.dataTransfer.files[0];

    if (!validateImage(file)) return;

    imageInput.value = "";
    showSelectedImage(file);
});


// STOP CAMERA
function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    cameraVideo.srcObject = null;
    cameraVideo.style.display = "none";

    startCameraBtn.textContent = "Start Camera";
    captureImageBtn.disabled = true;

    cameraPlaceholder.classList.remove("hidden");
    cameraCanvas.hidden = true;
}


// SWITCH TO UPLOAD TAB
uploadTab.addEventListener("click", () => {
    stopCamera();
    clearSelectedImage();
    clearPreviousResults();

    uploadTab.classList.add("active");
    cameraTab.classList.remove("active");

    uploadSection.classList.remove("hidden");
    cameraSection.classList.add("hidden");
});


// SWITCH TO CAMERA TAB
cameraTab.addEventListener("click", () => {
    stopCamera();
    clearSelectedImage();
    clearPreviousResults();

    cameraTab.classList.add("active");
    uploadTab.classList.remove("active");

    cameraSection.classList.remove("hidden");
    uploadSection.classList.add("hidden");
});


// START CAMERA
startCameraBtn.addEventListener("click", async () => {
    if (cameraStream) {
        stopCamera();
        return;
    }

    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user"
            },
            audio: false
        });

        cameraVideo.srcObject = cameraStream;
        cameraVideo.style.display = "block";

        await cameraVideo.play();

        cameraPlaceholder.classList.add("hidden");
        cameraCanvas.hidden = true;

        captureImageBtn.disabled = false;
        startCameraBtn.textContent = "Stop Camera";

    } catch (error) {
        message.textContent = "Unable to access the camera. Check your browser permissions.";
        console.error("Camera error:", error);
    }
});


// CAPTURE IMAGE
captureImageBtn.addEventListener("click", () => {
    if (!cameraStream) return;

    const width = cameraVideo.videoWidth;
    const height = cameraVideo.videoHeight;

    if (!width || !height) {
        message.textContent = "Camera is not ready. Please try again.";
        return;
    }

    cameraCanvas.width = width;
    cameraCanvas.height = height;

    const context = cameraCanvas.getContext("2d");
    context.drawImage(cameraVideo, 0, 0, width, height);

    cameraCanvas.hidden = false;
    cameraCanvas.style.width = "100%";
    cameraCanvas.style.height = "100%";
    cameraCanvas.style.objectFit = "cover";

    cameraVideo.style.display = "none";

    cameraPlaceholder.classList.add("hidden");
    captureImageBtn.disabled = true;

    cameraCanvas.toBlob((blob) => {
        if (!blob) {
            message.textContent = "Unable to capture image. Please try again.";
            return;
        }

        selectedFile = new File(
            [blob],
            "camera-capture.jpg",
            { type: "image/jpeg" }
        );

        detectBtn.disabled = false;
        retakeImageBtn.classList.remove("hidden");
        message.textContent = "";

        clearPreviousResults();

    }, "image/jpeg", 0.95);
});


// RETAKE IMAGE
retakeImageBtn.addEventListener("click", () => {
    selectedFile = null;

    cameraCanvas.hidden = true;
    cameraVideo.style.display = "block";

    captureImageBtn.disabled = false;
    retakeImageBtn.classList.add("hidden");

    detectBtn.disabled = true;
    message.textContent = "";

    clearPreviousResults();
});


// DISPLAY DETECTION DETAILS

function displayDetections(detections) {
    detectionList.innerHTML = "";

    detections.forEach((detection) => {
        let confidence = Number(detection.confidence);

        if (confidence <= 1) {
            confidence *= 100;
        }

        const item = document.createElement("div");
        item.className = "detection-item";

        const name = document.createElement("span");
        name.className = "detection-name";
        name.textContent = `Detected: ${detection.class || "Face"}`;

        const score = document.createElement("span");
        score.className = "detection-confidence";
        score.textContent = `Model confidence: ${confidence.toFixed(1)}%`;

        item.appendChild(name);
        item.appendChild(score);

        detectionList.appendChild(item);
    });

    detectionTotal.textContent =
        `${detections.length} ${detections.length === 1 ? "result" : "results"}`;
}


// RUN FACE DETECTION
detectBtn.addEventListener("click", async () => {
    if (!selectedFile) {
        message.textContent = "Please select or capture an image first.";
        return;
    }

    const formData = new FormData();
    formData.append("image", selectedFile);

    detectBtn.disabled = true;
    detectBtn.querySelector("span").textContent = "Processing...";
    message.textContent = "Analysing image...";
    resultStatus.textContent = "PROCESSING";

    try {
        const response = await fetch(`${API_URL}/predict`, {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Face detection failed.");
        }

        // DISPLAY PROCESSED IMAGE
        resultImage.src = data.image;

        // DISPLAY FACE COUNT
        const detections = data.detections || [];
        const total = data.total_faces ?? detections.length;

        faceCount.textContent = total;

        // DISPLAY INDIVIDUAL DETECTIONS
        displayDetections(detections);

        // UPDATE RESULTS PANEL
        emptyState.classList.add("hidden");
        results.classList.remove("hidden");

        resultStatus.textContent = "COMPLETE";
        message.textContent = "";

    } catch (error) {
        console.error("Detection error:", error);

        resultStatus.textContent = "ERROR";
        message.textContent = error.message || "Something went wrong. Please try again.";

    } finally {
        detectBtn.disabled = !selectedFile;
        detectBtn.querySelector("span").textContent = "Detect Faces";
    }
});
