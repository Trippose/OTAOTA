#!/usr/bin/env node
// 한국어: 빌드 스크립트 — 평문 src/index.html 인라인 합치기 + AES-256-GCM 페이지 암호화 + dist/ 출력
// 사용: OTA_RL_PWD1=xxx OTA_RL_PWD2=yyy node scripts/build.js

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');
const DOCS = path.join(ROOT, 'docs'); // GitHub Pages 배포 타깃
// 빌드마다 유니크한 버전 — sw.js CACHE_NAME에 주입되어 매 배포 새 SW 감지 → 자동 갱신
const BUILD_VERSION = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);

const PBKDF2_ITER = 600000;
const SALT_LEN = 16;
const IV_LEN = 12;

/* ============================================================
 * 환경 변수 로드 (.env 파일 또는 process.env)
 * ============================================================ */
function loadEnv() {
  const envPath = path.join(ROOT, '.env');
  if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(line => {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m) {
        const k = m[1];
        let v = m[2];
        // 따옴표 제거
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
          v = v.slice(1, -1);
        }
        if (!process.env[k]) process.env[k] = v;
      }
    });
  }
}

/* ============================================================
 * INCLUDE 마커 처리 — src/index.html의 @@INCLUDE:xxx.js@@ 를 src/xxx.js 내용으로 교체
 * ============================================================ */
function inlineModules() {
  const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  return html.replace(/<!--\s*@@INCLUDE:([^@]+)@@\s*-->/g, (_, file) => {
    const p = path.join(SRC, file.trim());
    if (!fs.existsSync(p)) {
      throw new Error(`INCLUDE 대상 없음: ${file}`);
    }
    return fs.readFileSync(p, 'utf8');
  });
}

/* ============================================================
 * AES-256-GCM 암호화
 *   1) PBKDF2(SHA-256, 600000) salt=salt, key 32 bytes
 *   2) AES-GCM iv=iv 12 bytes → ciphertext + authTag(16) 결합
 *   3) base64 인코딩
 * ============================================================ */
function encryptPayload(plaintext, password) {
  const salt = crypto.randomBytes(SALT_LEN);
  const iv = crypto.randomBytes(IV_LEN);
  const key = crypto.pbkdf2Sync(password, salt, PBKDF2_ITER, 32, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  const combined = Buffer.concat([encrypted, tag]);
  return {
    payload: combined.toString('base64'),
    salt: salt.toString('base64'),
    iv: iv.toString('base64')
  };
}

/* ============================================================
 * 로그인 게이트 HTML 생성 — dist/index.html
 * ============================================================ */
function buildGateHTML({ payload, salt, iv }) {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:;" />
  <title>잠금 해제 — OTA 예약 리스트</title>
  <link rel="manifest" href="./manifest.json" />
  <link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png" />
  <meta name="theme-color" content="#1e293b" />
  <style>
    *,*::before,*::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; height: 100%;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans KR", Roboto, sans-serif;
      background: #1e293b;
      color: #f8fafc;
      display: grid; place-items: center;
    }
    .gate {
      background: #0f172a;
      padding: 36px 40px;
      border-radius: 12px;
      max-width: 420px;
      width: 92%;
      box-shadow: 0 10px 40px rgba(0,0,0,0.4);
      border: 1px solid rgba(255,255,255,0.05);
    }
    .gate h1 {
      margin: 0 0 6px;
      font-size: 18px;
      font-weight: 700;
    }
    .gate .sub {
      color: #94a3b8;
      font-size: 13px;
      margin-bottom: 24px;
    }
    .gate label {
      display: block;
      color: #cbd5e1;
      font-size: 12px;
      margin-bottom: 6px;
    }
    .gate input[type="password"] {
      width: 100%;
      padding: 10px 12px;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 6px;
      color: #f8fafc;
      font-size: 14px;
      font-family: 'Menlo', 'Consolas', monospace;
      letter-spacing: 1px;
      margin-bottom: 16px;
    }
    .gate input[type="password"]:focus {
      outline: none;
      border-color: #0d9488;
    }
    .gate button {
      width: 100%;
      padding: 12px;
      background: #0d9488;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .gate button:hover { background: #0f766e; }
    .gate button:disabled { background: #475569; cursor: not-allowed; }
    .gate .err {
      color: #fca5a5;
      font-size: 13px;
      margin-top: 12px;
      min-height: 18px;
    }
    .gate .hint {
      color: #64748b;
      font-size: 11px;
      margin-top: 18px;
      line-height: 1.5;
      text-align: center;
    }
    .gate .lock-icon {
      font-size: 32px;
      text-align: center;
      margin-bottom: 14px;
    }
  </style>
</head>
<body>
  <div class="gate">
    <div class="lock-icon">🔒</div>
    <h1>잠금 해제</h1>
    <div class="sub">두 비밀번호를 정확히 입력하세요</div>
    <form id="unlockForm" autocomplete="off">
      <label for="pwd1">비밀번호 1</label>
      <input id="pwd1" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" />
      <label for="pwd2">비밀번호 2</label>
      <input id="pwd2" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" />
      <button type="submit" id="unlockBtn">잠금 해제</button>
      <div class="err" id="errMsg" role="alert"></div>
    </form>
    <div class="hint">
      두 비번 중 하나라도 틀리면 페이지가 열리지 않습니다.<br/>
      AES-256-GCM 암호화 / PBKDF2-SHA256 ${PBKDF2_ITER.toLocaleString()}회 반복
    </div>
  </div>

  <script type="application/x-encrypted-payload" id="payload">${payload}</script>
  <script>
    (function () {
      const SALT = base64ToBytes('${salt}');
      const IV = base64ToBytes('${iv}');
      const PAYLOAD = base64ToBytes(document.getElementById('payload').textContent.trim());
      const ITER = ${PBKDF2_ITER};

      function base64ToBytes(b64) {
        const bin = atob(b64);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      }

      async function deriveKey(password) {
        const enc = new TextEncoder();
        const baseKey = await crypto.subtle.importKey(
          'raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']
        );
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: SALT, iterations: ITER, hash: 'SHA-256' },
          baseKey,
          { name: 'AES-GCM', length: 256 },
          false,
          ['decrypt']
        );
      }

      async function unlock(pwd1, pwd2) {
        const password = pwd1 + '|' + pwd2;
        const key = await deriveKey(password);
        const plaintext = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: IV },
          key,
          PAYLOAD
        );
        return new TextDecoder().decode(plaintext);
      }

      const form = document.getElementById('unlockForm');
      const errMsg = document.getElementById('errMsg');
      const btn = document.getElementById('unlockBtn');

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        errMsg.textContent = '';
        btn.disabled = true;
        btn.textContent = '복호화 중...';

        const pwd1 = document.getElementById('pwd1').value;
        const pwd2 = document.getElementById('pwd2').value;
        if (!pwd1 || !pwd2) {
          errMsg.textContent = '두 비번 모두 입력하세요';
          btn.disabled = false;
          btn.textContent = '잠금 해제';
          return;
        }

        try {
          const html = await unlock(pwd1, pwd2);
          // 복호화 성공 → DOMParser로 파싱 후 documentElement 교체 + script 수동 실행
          // (document.write 회피: XSS 안티패턴·성능 문제 회피. AES-GCM authTag로 무결성 보장됨)
          const newDoc = new DOMParser().parseFromString(html, 'text/html');
          const newRoot = document.importNode(newDoc.documentElement, true);
          document.replaceChild(newRoot, document.documentElement);

          // importNode로 복제된 script는 실행되지 않음 → 동일 내용·속성으로 새 script 생성 후 교체
          const scripts = Array.from(document.querySelectorAll('script'));
          for (const oldScript of scripts) {
            const fresh = document.createElement('script');
            if (oldScript.src) {
              fresh.src = oldScript.src;
              if (oldScript.defer) fresh.defer = true;
              if (oldScript.async) fresh.async = true;
            } else {
              fresh.textContent = oldScript.textContent;
            }
            if (oldScript.type) fresh.type = oldScript.type;
            oldScript.parentNode.replaceChild(fresh, oldScript);
          }
        } catch (err) {
          errMsg.textContent = '비번이 일치하지 않습니다';
          btn.disabled = false;
          btn.textContent = '잠금 해제';
          document.getElementById('pwd1').value = '';
          document.getElementById('pwd2').value = '';
          document.getElementById('pwd1').focus();
        }
      });

      document.getElementById('pwd1').focus();
    })();
  </script>
</body>
</html>
`;
}

/* ============================================================
 * public/ 자산 dist/로 복사
 * ============================================================ */
function copyPublic() {
  function copyRecursive(src, dest) {
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      for (const f of fs.readdirSync(src)) {
        copyRecursive(path.join(src, f), path.join(dest, f));
      }
    } else {
      // sw.js는 빌드 버전을 주입해 매 배포마다 새 SW로 인식되게 함
      if (path.basename(src) === 'sw.js') {
        const content = fs.readFileSync(src, 'utf8').replace(/__BUILD_VERSION__/g, BUILD_VERSION);
        fs.writeFileSync(dest, content);
      } else {
        fs.copyFileSync(src, dest);
      }
    }
  }
  if (!fs.existsSync(PUBLIC_DIR)) return;
  copyRecursive(PUBLIC_DIR, DIST);
}

/* ============================================================
 * docs/ 동기화 — 빌드된 dist/ 전체를 GitHub Pages 배포 타깃으로 복사
 * ============================================================ */
function syncDocs() {
  if (fs.existsSync(DOCS)) fs.rmSync(DOCS, { recursive: true, force: true });
  fs.mkdirSync(DOCS, { recursive: true });
  function cp(src, dest) {
    const st = fs.statSync(src);
    if (st.isDirectory()) {
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      for (const f of fs.readdirSync(src)) cp(path.join(src, f), path.join(dest, f));
    } else {
      fs.copyFileSync(src, dest);
    }
  }
  cp(DIST, DOCS);
}

/* ============================================================
 * 메인
 * ============================================================ */
function main() {
  loadEnv();

  const pwd1 = process.env.OTA_RL_PWD1;
  const pwd2 = process.env.OTA_RL_PWD2;
  if (!pwd1 || !pwd2) {
    console.error('❌ 환경변수 OTA_RL_PWD1, OTA_RL_PWD2 필요');
    console.error('   env.template.txt를 .env로 복사 후 비번 설정');
    process.exit(1);
  }
  if (pwd1.length < 4 || pwd2.length < 4) {
    console.error('❌ 비번이 4자 미만 — 너무 짧음');
    process.exit(1);
  }
  if (pwd1.length < 12 || pwd2.length < 12) {
    console.warn('⚠ 비번이 12자 미만 — 운영 배포 전 강력 비번으로 교체 권고');
  }

  console.log('📋 인라인 합치기...');
  const html = inlineModules();
  console.log(`   평문 크기: ${(html.length / 1024).toFixed(1)} KB`);

  console.log('🔐 AES-256-GCM 암호화 중...');
  const combined = pwd1 + '|' + pwd2;
  const { payload, salt, iv } = encryptPayload(html, combined);
  console.log(`   암호문 크기: ${(payload.length / 1024).toFixed(1)} KB (base64)`);

  console.log('📦 dist/ 생성...');
  if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  fs.writeFileSync(path.join(DIST, 'index.html'), buildGateHTML({ payload, salt, iv }));
  console.log('   dist/index.html 작성');

  copyPublic();
  console.log(`   public/ → dist/ 복사 완료 (sw 버전: ${BUILD_VERSION})`);

  syncDocs();
  console.log('   dist/ → docs/ 동기화 완료 (GitHub Pages 배포본)');

  console.log('\n✅ 빌드 완료 — dist/index.html + docs/');
  console.log('   로컬 테스트: npm run serve');
  console.log('   배포: docs/ 커밋 후 GitHub Pages에 push');
}

main();
