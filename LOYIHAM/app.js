let uploadedImageSrc = "";
let aiReady = false;
let cloudPeople = [];

async function unlockSystem() {
    const password = document.getElementById("userPassInput").value.trim();
    const res = await fetch("/api/baza?action=login_user", {
        method: "POST",
        body: JSON.stringify({ password })
    });
    const data = await res.json();
    if (data.ok) {
        document.getElementById("userLock").style.display = "none";
        initAI();
    } else {
        alert("Kirish paroli noto'g'ri!");
    }
}

// Telefon rasmlarini AI uchun optimal o'lchamga keltirish
function resizeForAI(dataUrl) {
    return new Promise(resolve => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            const maxDim = 640;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
                if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
                else { w = Math.round(w * maxDim / h); h = maxDim; }
            }
            canvas.width = w;
            canvas.height = h;
            canvas.getContext("2d").drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", 0.85));
        };
        img.src = dataUrl;
    });
}

document.getElementById("uploadBtn").onclick = () => document.getElementById("fileInput").click();

document.getElementById("fileInput").onchange = function(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(e) {
        uploadedImageSrc = await resizeForAI(e.target.result);
        const qImg = document.getElementById("queryImage");
        qImg.src = uploadedImageSrc;
        qImg.style.display = "block";
        qImg.style.objectPosition = "top center";
        document.getElementById("queryPlaceholder").style.display = "none";
        document.getElementById("sysStatus").innerText = "Rasm yuklandi. Qidirishga tayyor";
    };
    reader.readAsDataURL(file);
};

async function loadCloudData() {
    const res = await fetch("/api/baza");
    cloudPeople = await res.json();
    document.getElementById("dbConnStatus").innerText = "HTTPS Bulut (" + cloudPeople.length + " ta shaxs)";
}

async function initAI() {
    await faceapi.nets.ssdMobilenetv1.loadFromUri('./models');
    await faceapi.nets.faceLandmark68Net.loadFromUri('./models');
    await faceapi.nets.faceRecognitionNet.loadFromUri('./models');
    aiReady = true;
    document.getElementById("sysStatus").innerText = "Kutish rejimida (AI tayyor)";
    await loadCloudData();
}

document.getElementById("searchBtn").onclick = async function() {
    if (!uploadedImageSrc) return alert("Avval rasm tanlang!");
    if (!aiReady) return alert("AI yuklanmoqda!");

    document.getElementById("scanLine").style.display = "block";
    document.getElementById("sysStatus").innerText = "HTTPS bazadan qidirilmoqda...";
    await loadCloudData();

    const qImgEl = await faceapi.fetchImage(uploadedImageSrc);
    const options = new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 });
    const qDet = await faceapi.detectSingleFace(qImgEl, options).withFaceLandmarks().withFaceDescriptor();
    document.getElementById("scanLine").style.display = "none";

    if (!qDet) return alert("Rasmda yuz aniqlanmadi! Yuz aniqroq ko'ringan rasm yuklang.");
    if (!cloudPeople.length) return alert("Bulutli baza bo'sh!");

    let bestMatch = null, lowestDist = 1.0;
    cloudPeople.forEach(p => {
        if (p.descriptor) {
            const dist = faceapi.euclideanDistance(qDet.descriptor, new Float32Array(p.descriptor));
            if (dist < lowestDist) { lowestDist = dist; bestMatch = p; }
        }
    });

    let sim = lowestDist < 0.55 ? Math.min(99, Math.round(75 + (0.55 - lowestDist) * 45)) : Math.max(0, Math.round((1 - lowestDist) * 100));
    document.getElementById("matchPercent").innerText = sim + "%";

    if (bestMatch && lowestDist < 0.58) {
        const dbImg = document.getElementById("dbImage");
        dbImg.src = bestMatch.photo; dbImg.style.display = "block";
        dbImg.style.objectPosition = "top center";
        document.getElementById("dbPlaceholder").style.display = "none";
        document.getElementById("personName").innerText = bestMatch.name;
        document.getElementById("personAge").innerText = bestMatch.age;
        document.getElementById("personAddress").innerText = bestMatch.address;
        document.getElementById("gaugeCircle").style.background = `conic-gradient(#10b981 ${sim * 3.6}deg, #1e293b 0deg)`;
        document.getElementById("sysStatus").innerText = "Shaxs identifikatsiya qilindi";
        document.getElementById("lastMatch").innerText = "Tasdiqlandi (" + sim + "%)";
    } else {
        document.getElementById("dbImage").style.display = "none";
        document.getElementById("dbPlaceholder").style.display = "block";
        document.getElementById("dbPlaceholder").innerText = "Bazada mos keluvchi shaxs topilmadi";
        document.getElementById("personName").innerText = "Aniqlanmadi";
        document.getElementById("personAge").innerText = "---";
        document.getElementById("personAddress").innerText = "---";
        document.getElementById("gaugeCircle").style.background = `conic-gradient(#ef4444 ${sim * 3.6}deg, #1e293b 0deg)`;
        document.getElementById("sysStatus").innerText = "Bazada topilmadi";
        document.getElementById("lastMatch").innerText = "Rad etildi (" + sim + "%)";
    }
};
