# Configuração local do ElevenLabs no Windows. A chave nunca é exibida no console.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$arquivo = Join-Path $PSScriptRoot '.env.local'

$janela = New-Object System.Windows.Forms.Form
$janela.Text = 'VazaApp | Configurar áudio'
$janela.StartPosition = 'CenterScreen'
$janela.ClientSize = New-Object System.Drawing.Size(480, 170)
$janela.FormBorderStyle = 'FixedDialog'
$janela.MaximizeBox = $false

$instrucao = New-Object System.Windows.Forms.Label
$instrucao.Text = "Cole sua chave do ElevenLabs com permissão para Text to Speech.`r`nEla será salva apenas no arquivo .env.local deste backend."
$instrucao.SetBounds(16, 15, 450, 44)
$janela.Controls.Add($instrucao)

$campo = New-Object System.Windows.Forms.TextBox
$campo.UseSystemPasswordChar = $true
$campo.AccessibleName = 'Chave do ElevenLabs'
$campo.SetBounds(16, 68, 448, 28)
$janela.Controls.Add($campo)

$salvar = New-Object System.Windows.Forms.Button
$salvar.Text = 'Salvar chave'
$salvar.SetBounds(348, 115, 116, 31)
$janela.Controls.Add($salvar)
$janela.AcceptButton = $salvar
$salvar.Add_Click({
    $chave = $campo.Text.Trim()
    if ($chave -notmatch '^[a-zA-Z0-9_.-]{16,256}$') {
        [void][System.Windows.Forms.MessageBox]::Show('Confira se você copiou a chave completa do ElevenLabs.')
        return
    }
    $linhas = if (Test-Path -LiteralPath $arquivo) { [IO.File]::ReadAllLines($arquivo) }
    $novas = @($linhas | Where-Object { $_ -ne $null -and $_ -notmatch '^\s*(?:export\s+)?ELEVENLABS_API_KEY\s*=' })
    $novas += 'ELEVENLABS_API_KEY=' + $chave
    try {
        [IO.File]::WriteAllLines($arquivo, [string[]]$novas, [Text.UTF8Encoding]::new($false))
        $campo.Clear()
        [void][System.Windows.Forms.MessageBox]::Show('Chave salva. No VazaApp, clique em Gerar áudio.')
        $janela.Close()
    } catch {
        [void][System.Windows.Forms.MessageBox]::Show('Não foi possível salvar a chave. Confira a permissão de escrita na pasta do backend.')
    }
})
try { [void]$janela.ShowDialog() } finally { $janela.Dispose() }
