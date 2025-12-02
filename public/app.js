const transcriptEl = document.getElementById('transcript');
const summBtn = document.getElementById('summBtn');
const keywordsBtn = document.getElementById('keywordsBtn');
const notesBtn = document.getElementById('notesBtn');
const summaryEl = document.getElementById('summary');
const keywordsEl = document.getElementById('keywords');
const bulletsEl = document.getElementById('bullets');
const numSent = document.getElementById('numSent');
const numVal = document.getElementById('numVal');
const downloadBtn = document.getElementById('downloadBtn');
const fileInput = document.getElementById('fileInput');
const clearBtn = document.getElementById('clearBtn');
const sampleBtn = document.getElementById('sampleBtn');
const saveBtn = document.getElementById('saveBtn'); // ✅ new save button

numSent.addEventListener('input', ()=>{ 
  numVal.textContent = numSent.value + ' sentences'; 
});

// --------------------
// --------------------
// Recording (SpeechRecognition)
// --------------------
const recBtn = document.getElementById('recBtn');
const stopRecBtn = document.getElementById('stopRecBtn');
const recStatus = document.getElementById('recStatus');

let recognition = null;
let finalTranscript = "";

if (window.SpeechRecognition || window.webkitSpeechRecognition) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onstart = () => {
    finalTranscript = "";        // reset
    transcriptEl.value = "";     // clear textarea
    recStatus.textContent = "Recording...";
    recBtn.disabled = true;
    stopRecBtn.disabled = false;
  };

  recognition.onerror = (e) => {
    console.error("Recognition error:", e);
    recStatus.textContent = "Error: " + (e.error || "unknown");
  };

  recognition.onend = () => {
    recStatus.textContent = "Stopped";
    recBtn.disabled = false;
    stopRecBtn.disabled = true;
  };

  recognition.onresult = (event) => {
    let interimText = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const r = event.results[i];
      if (r.isFinal) finalTranscript += r[0].transcript + " ";
      else interimText += r[0].transcript + " ";
    }
    transcriptEl.value = (finalTranscript + interimText).trim();
  };
} else {
  recBtn.disabled = true;
  stopRecBtn.disabled = true;
  recStatus.textContent = "SpeechRecognition not supported in this browser";
}

// Buttons
recBtn.addEventListener('click', () => {
  if (!recognition) return alert("SpeechRecognition not supported");
  finalTranscript = "";
  transcriptEl.value = "";
  recognition.start();
});

stopRecBtn.addEventListener('click', () => {
  if (recognition) recognition.stop();
});

// File upload / Clear / Sample
// --------------------
fileInput.addEventListener('change', async (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  if(f.type !== 'text/plain' && !f.name.endsWith('.txt')){ alert('Please upload a .txt file'); return; }
  const txt = await f.text();
  transcriptEl.value = txt;
});

clearBtn.addEventListener('click', ()=>{
  transcriptEl.value='';
  summaryEl.textContent='';
  keywordsEl.innerHTML='';
  bulletsEl.innerHTML='';
});

sampleBtn.addEventListener('click', ()=>{
  transcriptEl.value = SAMPLE;
});

// --------------------
// Summarize / Keywords / Bullets
// --------------------
summBtn.addEventListener('click', ()=>{
  const text = transcriptEl.value.trim();
  if(!text){ alert('Please provide a transcript or record one.'); return; }
  const s = summarize(text, parseInt(numSent.value));
  summaryEl.textContent = s;
});

keywordsBtn.addEventListener('click', ()=>{
  const text = transcriptEl.value.trim();
  if(!text){ alert('Provide transcript'); return;}
  const k = extractKeywords(text,10);
  renderKeywords(k);
});

notesBtn.addEventListener('click', ()=>{
  const text = transcriptEl.value.trim();
  if(!text){ alert('Provide transcript'); return;}
  const b = generateBullets(text,8);
  renderBullets(b);
});

// --------------------
// Download Summary
// --------------------
downloadBtn.addEventListener('click', ()=>{
  const s = summaryEl.textContent.trim(); 
  if(!s){ alert('No summary to download'); return; }
  const blob = new Blob([s], {type:'text/plain'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lecture-summary.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

// --------------------
// Save Summary to DB
// --------------------
saveBtn.addEventListener('click', async () => {
  const originalText = transcriptEl.value.trim();
  const summaryText = summaryEl.textContent.trim();
  const keywordsArr = Array.from(document.querySelectorAll(".kw")).map(el => el.textContent);
  const bulletsArr = generateBullets(originalText, 8);

  if(!summaryText) return alert("No summary to save");

  const res = await fetch("/api/save-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      originalText,
      summaryText,
      keywords: keywordsArr,
      bulletPoints: bulletsArr,
      transcript: originalText
    })
  });

  const data = await res.json();
  if(data.success) alert("Summary saved successfully!");
});

 const historyBtn = document.getElementById('historyBtn');
  historyBtn.addEventListener('click', () => {
    window.location.href = 'history.html';
  });
// --------------------
// Render helpers
// --------------------
function renderKeywords(k){ 
  keywordsEl.innerHTML=''; 
  k.forEach(w=>{ 
    const el = document.createElement('span'); 
    el.className='kw'; 
    el.textContent = w; 
    keywordsEl.appendChild(el); 
  }); 
}

function renderBullets(b){ 
  bulletsEl.innerHTML=''; 
  const ul = document.createElement("ul");
  b.forEach(x => {
    const li = document.createElement("li");
    li.textContent = x;
    ul.appendChild(li);
  });
  bulletsEl.appendChild(ul);
}

// --------------------
// Text processing helpers
// --------------------
const STOPWORDS = new Set(('a about above after again against all am an and any are aren as at be because been before being below between both but by can could didn do does doing don down during each few for from further had hasn have having he her here hers herself him himself his how i if in into is isn it its itself just let me more most mustn my myself no nor not of off on once only or other ought our ours ourselves out over own same shan she should shouldn so some such than that the their theirs them themselves then there these they this those through to too under until up very was weren we were what when where which while who whom why will with won would wouldn you your yours yourself yourselves'.split(' ')));

function tokenizeSentences(text){ return text.match(/[^.!?\n]+[.!?]?/g)?.map(s=>s.trim()).filter(Boolean) || [text]; }
function tokenizeWords(text){ return text.toLowerCase().replace(/[\d_]/g,' ').replace(/[^a-z\s]/g,' ').split(/\s+/).filter(Boolean); }
function buildFrequency(words){ const freq={}; words.forEach(w=>{ if(STOPWORDS.has(w)) return; freq[w]=(freq[w]||0)+1; }); return freq; }
function sentenceScore(sentence,freq){ const words=tokenizeWords(sentence); if(words.length===0) return 0; let score=0,count=0; words.forEach(w=>{ if(freq[w]){score+=freq[w];count++;}}); return count? score/Math.sqrt(words.length):0; }
function summarize(text,n=4){ const sents=tokenizeSentences(text); if(sents.length<=n) return sents.join("\n"); const words=tokenizeWords(text); const freq=buildFrequency(words); const scores=sents.map(s=>({s,score:sentenceScore(s,freq)})); scores.sort((a,b)=>b.score-b.score); const top=scores.slice(0,n).sort((a,b)=>text.indexOf(a.s)-text.indexOf(b.s)); return top.map(x=>x.s).join("\n"); }
function extractKeywords(text,k=10){ const words=tokenizeWords(text); const freq=buildFrequency(words); const arr=Object.keys(freq).map(w=>[w,freq[w]]); arr.sort((a,b)=>b[1]-a[1]); return arr.slice(0,k).map(x=>x[0]); }
function generateBullets(text,k=8){ const sents=tokenizeSentences(text); const freq=buildFrequency(tokenizeWords(text)); const scored=sents.map(s=>({s,score:sentenceScore(s,freq)})).sort((a,b)=>b.score-b.score); return scored.slice(0,k).map(x=>x.s.replace(/\s+/g,' ').trim()); }

// --------------------
// Sample text
// --------------------
const SAMPLE = `In today's lecture we discuss the fundamentals of machine learning. We begin with supervised learning which includes regression and classification techniques. Regression models estimate continuous outputs while classification models predict discrete labels. Important algorithms are linear regression, logistic regression, decision trees, and support vector machines.

We then move to unsupervised learning such as clustering and dimensionality reduction. Clustering groups similar data points together; k-means is a popular algorithm. Dimensionality reduction techniques like PCA are used to reduce feature space.

Finally, we touch on neural networks and deep learning, which use layers of nonlinear transformations to learn hierarchical representations. Training uses gradient-based optimization and requires careful tuning of hyperparameters like learning rate and regularization.`;
