const socket = io();
let currentUser = null;
let allAdds = [];

// --- Login / Register (örnek simülasyon) ---
function login(username, password){
  socket.emit("loginUser", {username, password});
}

function register(username, password){
  const newUser = {
    id: Date.now().toString(),
    username,
    password,
    role: "user",
    followers: [],
    verified: false
  };
  socket.emit("registerUser", newUser);
}

// --- Giriş / Kayıt yanıtları ---
socket.on("loginSuccess", (user)=>{
  currentUser = user;
  console.log("Giriş başarılı:", currentUser.username);
  loadMainPage();
});

socket.on("loginFail", (msg)=> alert("Hata: " + msg));
socket.on("registerSuccess", (user)=>{
  alert("Kayıt başarılı: " + user.username);
});
socket.on("registerFail", (msg)=> alert("Hata: " + msg));

// --- ReAdd's yükleme ---
socket.on("allAdds", (adds)=>{
  allAdds = adds;
  renderAdds();
});

socket.on("updateAdds", (add)=>{
  allAdds.push(add);
  renderAdds();
});

// --- Beğeni / Dislike ---
function likeAdd(addId){
  socket.emit("likeAdd", {id:addId, type:"like"});
}

function dislikeAdd(addId){
  socket.emit("likeAdd", {id:addId, type:"dislike"});
}

// --- Takip et ---
function followUser(targetId){
  if(!currentUser) return;
  socket.emit("followUser", {userId:targetId, followerId:currentUser.id});
}

// --- Bildirimler ---
socket.on("notification", (notif)=>{
  alert("Bildirim: " + notif.message);
});

// --- Add's render fonksiyonu ---
function renderAdds(){
  const containers = {
    popular: document.getElementById("popularAdds"),
    viewed: document.getElementById("mostViewedAdds"),
    liked: document.getElementById("mostLikedAdds"),
    new: document.getElementById("newAdds")
  };
  
  if(!containers.popular) return;
  Object.values(containers).forEach(c => c.innerHTML = "");

  // En Popüler
  allAdds.sort((a,b)=> (b.likes + (b.views||0)) - (a.likes + (a.views||0)));
  allAdds.slice(0,4).forEach(a => containers.popular.appendChild(createAddCard(a)));

  // En Çok İzlenen
  allAdds.sort((a,b)=> (b.views||0) - (a.views||0));
  allAdds.slice(0,4).forEach(a => containers.viewed.appendChild(createAddCard(a)));

  // En Çok Beğenilen
  allAdds.sort((a,b)=> b.likes - a.likes);
  allAdds.slice(0,4).forEach(a => containers.liked.appendChild(createAddCard(a)));

  // Yeni
  allAdds.sort((a,b)=> b.id - a.id);
  allAdds.slice(0,4).forEach(a => containers.new.appendChild(createAddCard(a)));
}

// --- Add's kartı oluştur ---
function createAddCard(add){
  const div = document.createElement("div");
  div.className = "add-card";
  div.innerHTML = `<strong>${add.title}</strong><br>Likes: ${add.likes||0} Views: ${add.views||0}`;
  div.onclick = ()=> alert("Shorts moduna geçildi: " + add.title);
  return div;
}
