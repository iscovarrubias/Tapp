# Crea la llave de firma de Pirfect (se hace UNA sola vez).
#
# Uso, en PowerShell desde la carpeta del proyecto:
#   powershell -ExecutionPolicy Bypass -File android\crear-llave.ps1
#
# Te pide una contrasena (escribela dos veces) y tus datos basicos.
# La llave queda en %USERPROFILE%\Pirfect-llave\pirfect-upload.jks y los datos
# para firmar en %USERPROFILE%\.gradle\gradle.properties, fuera del proyecto.
# GUARDA una copia de la carpeta Pirfect-llave y la contrasena en un lugar seguro:
# sin ellas no podras publicar actualizaciones.

$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:USERPROFILE 'Pirfect-llave'
$jks = Join-Path $dir 'pirfect-upload.jks'
$alias = 'pirfect-upload'

if (Test-Path $jks) {
  Write-Host "Ya existe una llave en $jks. No se crea otra para no perderla." -ForegroundColor Yellow
  exit 1
}

# Busca keytool: JAVA_HOME, Android Studio o el PATH.
$candidatos = @()
if ($env:JAVA_HOME) { $candidatos += Join-Path $env:JAVA_HOME 'bin\keytool.exe' }
$candidatos += 'C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe'
$keytool = $candidatos | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $keytool) { $keytool = (Get-Command keytool -ErrorAction SilentlyContinue).Source }
if (-not $keytool) { throw 'No encontre keytool. Instala Android Studio o define JAVA_HOME.' }

$p1 = Read-Host 'Elige una contrasena para la llave (minimo 6 caracteres)' -AsSecureString
$p2 = Read-Host 'Repitela' -AsSecureString
$plain1 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p1))
$plain2 = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($p2))
if ($plain1 -ne $plain2) { throw 'Las contrasenas no coinciden. Vuelve a ejecutar el script.' }
if ($plain1.Length -lt 6) { throw 'La contrasena debe tener al menos 6 caracteres.' }

$nombre = Read-Host 'Tu nombre o el de tu estudio (aparece dentro del certificado)'
$pais = Read-Host 'Codigo de pais de 2 letras (por ejemplo CL)'

New-Item -ItemType Directory -Force -Path $dir | Out-Null
& $keytool -genkeypair -v -storetype PKCS12 -keystore $jks -alias $alias `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -storepass $plain1 -keypass $plain1 `
  -dname "CN=$nombre, O=Pirfect, C=$pais"
if ($LASTEXITCODE -ne 0) { throw 'keytool fallo.' }

$gradleDir = Join-Path $env:USERPROFILE '.gradle'
New-Item -ItemType Directory -Force -Path $gradleDir | Out-Null
$props = Join-Path $gradleDir 'gradle.properties'
$ruta = $jks -replace '\\', '/'
$lineas = @(
  '',
  '# Llave de firma de Pirfect',
  "PIRFECT_UPLOAD_STORE_FILE=$ruta",
  "PIRFECT_UPLOAD_KEY_ALIAS=$alias",
  "PIRFECT_UPLOAD_STORE_PASSWORD=$plain1",
  "PIRFECT_UPLOAD_KEY_PASSWORD=$plain1"
)
Add-Content -Path $props -Value $lineas -Encoding ASCII

Write-Host ''
Write-Host "Listo. Llave creada en $jks" -ForegroundColor Green
Write-Host 'Ahora copia la carpeta Pirfect-llave a un pendrive o a tu nube y anota la contrasena en un lugar seguro.' -ForegroundColor Green
