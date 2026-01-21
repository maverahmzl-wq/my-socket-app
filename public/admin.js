const socket = io();
let currentUser = null;
let allUsers = [];
let allAdds = [];
let reports = [];

// --- Girişten sonra admin kontrolü ---
socket.on("loginSuccess", (user)=>{
  currentUser = user;
  if(currentUser.role === "admin"){
    console.log("Admin modu aktif");
    loadAdminPanel();
  }
});

// --- Admin paneli yükleme ---
function loadAdminPanel(){
  const container = document.getElementById("adminPanel");
  if(!container) return;

  container.innerHTML = `
    <h3>Doğrulama İstekleri</h3>
    <div id="verificationRequests"></div>
    <h3>Bildirimler</h3>
    <div id="reportContainer"></div>
  `;

  socket.emit("getVerificationRequests");
  socket.emit("getReports");
}

// --- Kullanıcı doğrulama ekleme ---
function addVerification(userId){
  if(!currentUser || currentUser.role !== "admin") return;
  socket.emit("verifyUser", {adminId: currentUser.id, targetId: userId});
}

// --- Doğrulamayı geri al ---
function removeVerification(userId){
  const user = allUsers.find(u=>u.id===userId);
  if(user) user.verified = false;
  socket.emit("userVerified", {id:userId, remove:true});
  renderVerificationRequests();
}

// --- Add's silme ---
function deleteAddAdmin(addId){
  if(!currentUser || currentUser.role !== "admin") return;
  if(confirm("Bu Add's'ı silmek istediğine emin misin?")){
    socket.emit("deleteAdd", {adminId: currentUser.id, addId: addId});
  }
}

// --- Bildirim yönetimi ---
socket.on("newReport", (report)=>{
  reports.push(report);
  renderReports();
});

function renderReports(){
  const container = document.getElementById("reportContainer");
  if(!container) return;
  container.innerHTML = "";

  reports.forEach(r=>{
    const div = document.createElement("div");
    div.style.border="1px solid #ccc";
    div.style.padding="5px";
    div.style.margin="5px 0";
    div.innerHTML = `
      <strong>${r.from}</strong> → <strong>${r.target}</strong> <br>
      Nedeni: ${r.reason} <br>
      <button onclick="resolveReport('${r.id}')">Çöz</button>
    `;
    container.appendChild(div);
  });
}

function resolveReport(reportId){
  reports = reports.filter(r=>r.id!==reportId);
  socket.emit("resolveReport", reportId);
  renderReports();
}

// --- Takipçi güncelleme ---
socket.on("updateFollowers", ({userId, followers})=>{
  const user = allUsers.find(u=>u.id===userId);
  if(user) user.followers = followers;
});

// --- Admin: Doğrulama isteklerini render ---
socket.on("newVerifyRequest", (user)=>{
  allUsers.push(user);
  renderVerificationRequests();
});

function renderVerificationRequests(){
  const container = document.getElementById("verificationRequests");
  if(!container) return;

  container.innerHTML = "";
  allUsers.filter(u=>!u.verified).forEach(user=>{
    const div = document.createElement("div");
    div.style.border="1px solid #ccc";
    div.style.padding="5px";
    div.style.margin="5px 0";
    div.innerHTML = `
      ${user.username} (ID: ${user.id})
      <button onclick="addVerification('${user.id}')">Doğrula</button>
      <button onclick="removeVerification('${user.id}')">Geri Al</button>
    `;
    container.appendChild(div);
  });
}

// --- Admin Add's silme güncelle ---
socket.on("addDeleted", (addId)=>{
  allAdds = allAdds.filter(a=>a.id!==addId);
  console.log("Add's silindi:", addId);
});

// --- Kullanıcı doğrulama rozeti geldiğinde ---
socket.on("userVerified", ({id})=>{
  const user = allUsers.find(u=>u.id===id);
  if(user) user.verified = true;
  console.log(`Kullanıcı doğrulandı: ${id}`);
});
