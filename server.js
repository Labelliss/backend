const express = require("express");
const cors = require("cors");
const mqtt = require("mqtt");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 3000;

// ================= MQTT =================

const mqttTopic = "gedungO/monitoring";

const mqttClient = mqtt.connect(
  "mqtts://f3c15719bfd1490cb18d40c948d93f6b.s1.eu.hivemq.cloud:8884",
  {
    username: "DevCD2",
    password: "Qazwsx#2",
  }
);

let sensorHistory = [];
let notifClients = [];

// ================= MQTT CONNECT =================

mqttClient.on("connect", () => {
  console.log("✅ MQTT Connected");

  mqttClient.subscribe(mqttTopic);
});

// ================= MQTT RECEIVE =================

mqttClient.on("message", (topic, message) => {
  try {
    const data = JSON.parse(message.toString());

    console.log("📥 MQTT DATA:", data);

    processIncomingData(data);

  } catch (err) {
    console.log("❌ MQTT Parse Error");
  }
});

// ================= PROCESS DATA =================

function processIncomingData(data) {

  const now = new Date();

  const formatted = {
    ...data,
    timestamp: now.toISOString(),
    time: now.toLocaleTimeString("id-ID", {
      hour12: false
    })
  };

  sensorHistory.unshift(formatted);

  if(sensorHistory.length > 5000){
    sensorHistory.pop();
  }

  // ================= WARNING NOTIFICATION =================

  const power = data.power ?? data.p ?? 0;

  if(power > 1000){

    const notif = {
      title: "⚠️ Warning Lonjakan Daya",
      body: `Daya mencapai ${power.toFixed(0)} Watt`
    };

    notifClients.forEach(client => {
      client.res.write(`data: ${JSON.stringify(notif)}\n\n`);
    });
  }
}

// ================= API GET HISTORY =================

app.get("/api/history", (req,res)=>{
  res.json(sensorHistory);
});

// ================= API SAVE DATA =================

app.post("/api/data", (req,res)=>{

  processIncomingData(req.body);

  res.json({
    success:true
  });
});

// ================= SSE NOTIFICATION =================

app.get("/notifications", (req,res)=>{

  res.setHeader("Content-Type","text/event-stream");
  res.setHeader("Cache-Control","no-cache");
  res.setHeader("Connection","keep-alive");

  const clientId = Date.now();

  const newClient = {
    id: clientId,
    res
  };

  notifClients.push(newClient);

  req.on("close", ()=>{
    notifClients = notifClients.filter(
      c => c.id !== clientId
    );
  });
});

// ================= AI ANALYSIS =================

app.post("/api/ai-analysis", async (req,res)=>{

  // sementara dummy dulu
  // nanti bisa connect Gemini API

  const analysis = `
RINGKASAN AUDIT ENERGI

• Konsumsi daya gedung tergolong stabil.
• Terdapat beberapa lonjakan daya pada jam sibuk.
• Nilai power factor masih perlu ditingkatkan.
• Disarankan pemasangan kapasitor bank.
• Optimasi penggunaan HVAC dapat menghemat energi.
`;

  res.json({
    analysis
  });
});

// ================= START SERVER =================

app.listen(PORT, ()=>{
  console.log(`🚀 Server running on port ${PORT}`);
});