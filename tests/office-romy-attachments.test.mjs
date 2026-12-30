import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('Romy uses the existing Window attachment UI, not a new picker',()=>{
  const app=read('app/app.js'),html=read('app/index.html');
  assert.ok(app.includes("const CHAT_UPLOAD_MAX_BYTES=12*1024*1024"));
  assert.ok(app.includes("const CHAT_UPLOAD_MAX_TOTAL_BYTES=24*1024*1024"));
  assert.ok(app.includes("sb.storage.from(chatUploadBucket()).upload"));
  assert.ok(app.includes("function chatUploadBucket(){return 'isabella-uploads'}"),'engine bucket (der alte Assistent ist seit 08.12.2026 entfernt)');
  assert.ok(app.includes("if(copy.length)await persistOfficeAttachments(durableRequestId,copy);"),'the photo stays in the chat');
  assert.ok(app.includes("attachButton.onclick=()=>imageInput.click()"));
  assert.ok(app.includes("const attachments=files.length?await uploadChatFiles(files):[]"));
  assert.ok(!app.includes("if(OFFICE&&pendingChatFiles.length)"));
  assert.ok(app.includes("Array.isArray(m.metadata?.attachments)?m.metadata.attachments:[]"));
  assert.ok(html.includes('app.js?v=office102'));
  new Function(app);
});

test('Per-member Romy uploads have a private bucket with no anon policies',()=>{
  const sql=read('supabase/migrations/20261104230525_office_romy_uploads_v1.sql');
  assert.ok(sql.includes("values ('office-romy-uploads','office-romy-uploads',false,12582912)"));
  for(const policy of ['office_romy_uploads_read','office_romy_uploads_insert','office_romy_uploads_delete'])
    assert.ok(sql.includes('create policy '+policy));
  assert.ok(sql.includes('storage.foldername(objects.name)'));
  assert.ok(sql.includes('(select auth.uid())::text'));
  assert.ok(sql.includes("and (storage.foldername(objects.name))[2]='chat'"));
  assert.ok(!sql.includes('to anon'));
  assert.ok(sql.includes('add column attachments jsonb not null'));
  assert.ok(sql.includes("jsonb_array_length(attachments)>0"));
});
