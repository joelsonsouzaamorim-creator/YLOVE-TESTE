let currentMode = '';
let arquivosAcumulados = []; // Esta é a nossa "fila" que não deixa apagar

const mainMenu = document.getElementById('main-menu');
const toolArea = document.getElementById('tool-area');
const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const status = document.getElementById('status');
const toolTitle = document.getElementById('tool-title');
const compOptions = document.getElementById('compression-options');

document.getElementById('btn-show-merge').addEventListener('click', () => showTool('merge'));
document.getElementById('btn-show-compress').addEventListener('click', () => showTool('compress'));
document.getElementById('btn-back').addEventListener('click', showMenu);
document.getElementById('actionBtn').addEventListener('click', startProcess);

// Mudança importante aqui: o evento agora chama a função de acumular
fileInput.addEventListener('change', acumularArquivos);

function showTool(mode) {
    currentMode = mode;
    mainMenu.style.display = 'none';
    toolArea.style.display = 'block';
    
    // Resetar tudo ao entrar na ferramenta
    arquivosAcumulados = []; 
    fileInput.value = "";
    fileList.innerHTML = "";
    status.innerText = "";
    
    if (mode === 'merge') {
        toolTitle.innerText = "Juntar PDFs (Adicione quantos quiser)";
        fileInput.setAttribute('multiple', 'multiple');
        compOptions.style.display = 'none';
    } else {
        toolTitle.innerText = "Compactar PDF";
        fileInput.removeAttribute('multiple');
        compOptions.style.display = 'flex';
    }
}

function showMenu() {
    mainMenu.style.display = 'grid';
    toolArea.style.display = 'none';
    arquivosAcumulados = [];
}

// FUNÇÃO CHAVE: Ela pega os novos arquivos e soma com os que já estavam lá
function acumularArquivos() {
    const novosArquivos = Array.from(fileInput.files);
    
    if (currentMode === 'merge') {
        // Adiciona os novos arquivos ao final da nossa lista acumulada
        arquivosAcumulados = arquivosAcumulados.concat(novosArquivos);
    } else {
        // No modo compactar, apenas um arquivo por vez (substitui)
        arquivosAcumulados = [novosArquivos[0]];
    }

    atualizarInterface();
    fileInput.value = ""; // Limpa o input para você poder clicar e escolher o mesmo arquivo se quiser
}

function atualizarInterface() {
    if (arquivosAcumulados.length > 0) {
        fileList.innerHTML = `<strong>Fila de arquivos (${arquivosAcumulados.length}):</strong><br>`;
        arquivosAcumulados.forEach((file, index) => {
            fileList.innerHTML += `
                <div style="margin-bottom: 5px; background: #eee; padding: 5px; border-radius: 4px;">
                    ${index + 1}. 📄 ${file.name} 
                    <button onclick="removerArquivo(${index})" style="color:red; border:none; background:none; cursor:pointer; font-weight:bold;">[X]</button>
                </div>`;
        });
    } else {
        fileList.innerHTML = "";
    }
}

// Permite tirar um arquivo da lista se você selecionou errado
window.removerArquivo = function(index) {
    arquivosAcumulados.splice(index, 1);
    atualizarInterface();
};

async function startProcess() {
    if (arquivosAcumulados.length === 0) {
        status.innerText = "❌ Erro: Selecione os arquivos primeiro!";
        return;
    }

    status.innerHTML = "⏳ Processando... Isso acontece localmente.";

    try {
        if (currentMode === 'merge') {
            await executeMerge(arquivosAcumulados);
        } else {
            const level = document.querySelector('input[name="compLevel"]:checked').value;
            await executeCompress(arquivosAcumulados[0], level);
        }
    } catch (err) {
        status.innerText = "❌ Erro: " + err.message;
    }
}

async function executeMerge(lista) {
    const mergedPdf = await PDFLib.PDFDocument.create();

    for (const file of lista) {
        status.innerText = "⏳ Lendo: " + file.name;
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach(page => mergedPdf.addPage(page));
    }

    const bytes = await mergedPdf.save({ useObjectStreams: true });
    download(bytes, "pdf_unificado_final.pdf");
    status.innerHTML = "<span style='color:green'>✅ Sucesso! Download realizado.</span>";
}

async function executeCompress(file, level) {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
    const bytes = await pdfDoc.save({ 
        useObjectStreams: true,
        addDefaultPage: false,
        updateMetadata: level === 'extreme' ? false : true
    });
    download(bytes, `pdf_compactado_${level}.pdf`);
    status.innerHTML = "✅ Compactação finalizada!";
}

function download(bytes, filename) {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
