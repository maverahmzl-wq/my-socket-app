const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));
app.use(express.json());

// --- JSON dosyalarını yükleme ---
const usersFile = "./data/users.json";
const addsFile = "./data/adds.json";
const reportsFile = "./data/reports.json";

let users = [];
let adds = [];
let reports = [];

function loadJSON(file, defaultData){
  if(fs.existsSync(file)){
    return JSON.parse(fs.readFileSync(file,"utf-8"));
  } else {
    fs.writeFileSync(file, JSON.stringify(defaultData, null,2));
    return defaultData;
  }
}

users = loadJSON(usersFile, []);
adds = loadJSON(addsFile, []);
reports = loadJSON(reportsFile, []);

// --- Admin default ---
const adminUser = users.find(u=>u.username==="Reades");
if(!adminUser){
  const admin = {
    id: "ADM001",
    username: "Reades",
    password: "%^05=£34Rk45kS+9]$]₺42",
    role: "admin",
    followers: [],
    verified: true
  };
  users.push(admin);
  fs.writeFileSync(usersFile, JSON.stringify(users,null,2));
}

// --- Socket.io ---
io.on("connection", (socket) => {
  console.log("Yeni kullanıcı bağlandı:", socket.id);

  // --- Tüm Add's gönder ---
  socket.emit("allAdds", adds);

  // --- Yeni Add's ekleme ---
  socket.on("newAdd", (addData)=>{
    if(addData.duration > 25*60) addData.duration = 25*60; // 25 dakika sınır
    addData.id = Date.now();
    addData.likes = 0;
    addData.dislikes = 0;
    addData.views = 0;
    adds.push(addData);
    fs.writeFileSync(addsFile, JSON.stringify(adds,null,2));
    io.emit("updateAdds", addData);
  });

  // --- Beğeni / Dislike ---
  socket.on("likeAdd", ({id,type})=>{
    const add = adds.find(a=>a.id===id);
    if(!add) return;
    if(type==="like") add.likes++;
    if(type==="dislike") add.dislikes++;
    fs.writeFileSync(addsFile, JSON.stringify(adds,null,2));
    io.emit("likeUpdate", add);
  });

  // --- Takip ---
  socket.on("followUser", ({userId,followerId})=>{
    const user = users.find(u=>u.id===userId);
    if(user){
      user.followers = user.followers || [];
      if(!user.followers.includes(followerId)){
        user.followers.push(followerId);
        fs.writeFileSync(usersFile, JSON.stringify(users,null,2));
      }
      io.emit("updateFollowers",{userId, followers:user.followers.length});
    }
  });

  // --- Kullanıcı kayıt ---
  socket.on("registerUser",(newUser)=>{
    if(users.find(u=>u.username===newUser.username)){
      socket.emit("registerFail","Kullanıcı adı zaten var!");
      return;
    }
    users.push(newUser);
    fs.writeFileSync(usersFile, JSON.stringify(users,null,2));
    socket.emit("registerSuccess", newUser);
  });

  // --- Login ---
  socket.on("loginUser",({username,password})=>{
    const user = users.find(u=>u.username===username && u.password===password);
    if(user){
      socket.emit("loginSuccess", user);
    } else {
      socket.emit("loginFail","Hatalı kullanıcı adı veya şifre!");
    }
  });

  // --- Admin işlemleri ---
  socket.on("verifyUser", ({adminId,targetId})=>{
    const admin = users.find(u=>u.id===adminId && u.role==="admin");
    if(!admin) return;
    const target = users.find(u=>u.id===targetId);
    if(target){
      target.verified = true;
      fs.writeFileSync(usersFile, JSON.stringify(users,null,2));
      io.emit("userVerified",{id:targetId});
    }
  });

  socket.on("deleteAdd", ({adminId,addId})=>{
    const admin = users.find(u=>u.id===adminId && u.role==="admin");
    if(!admin) return;
    adds = adds.filter(a=>a.id!==addId);
    fs.writeFileSync(addsFile, JSON.stringify(adds,null,2));
    io.emit("addDeleted", addId);
  });

  // --- Bildirimler / Şikayet ---
  socket.on("reportUser", (report)=>{
    report.id = Math.random().toString(36).substr(2,9);
    reports.push(report);
    fs.writeFileSync(reportsFile, JSON.stringify(reports,null,2));
    io.emit("newReport", report);
  });

  socket.on("resolveReport",(reportId)=>{
    reports = reports.filter(r=>r.id!==reportId);
    fs.writeFileSync(reportsFile, JSON.stringify(reports,null,2));
    io.emit("reportResolved", reportId);
  });

  socket.on("disconnect",()=> console.log("Kullanıcı ayrıldı:",socket.id));
});

// --- Sunucu başlat ---
const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=> console.log(`Sunucu çalışıyor: ${PORT}`));
