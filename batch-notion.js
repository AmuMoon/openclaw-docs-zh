#!/usr/bin/env node
/**
 * Batch create Notion pages from Markdown files - Improved version
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const NOTION_KEY = fs.readFileSync('/Users/sawyer/.config/notion/api_key', 'utf8').trim();
const PARENT_PAGE_ID = '2fd9a892-b12e-819f-8b93-f60e4296b3c4';
const DOCS_DIR = './docs';

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function markdownToNotionBlocks(markdown) {
  const lines = markdown.split('\n');
  const blocks = [];
  let currentList = [];

  for (let line of lines) {
    if (!line.trim()) continue;

    // Headers
    if (line.startsWith('# ')) {
      blocks.push({
        object: 'block',
        type: 'heading_1',
        heading_1: { rich_text: [{ text: { content: line.substring(2).trim() } }] }
      });
    } else if (line.startsWith('## ')) {
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: [{ text: { content: line.substring(3).trim() } }] }
      });
    } else if (line.startsWith('### ')) {
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: { rich_text: [{ text: { content: line.substring(4).trim() } }] }
      });
    }
    // Blockquote
    else if (line.startsWith('>')) {
      blocks.push({
        object: 'block',
        type: 'quote',
        quote: { rich_text: [{ text: { content: line.substring(1).trim() } }] }
      });
    }
    // Unordered list
    else if (line.match(/^[-*]\s/)) {
      currentList.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: { rich_text: [{ text: { content: line.replace(/^[-*]\s/, '').trim() } }] }
      });
    }
    // Regular paragraph
    else {
      if (currentList.length > 0) {
        blocks.push(...currentList);
        currentList = [];
      }
      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: [{ text: { content: line.trim() } }] }
      });
    }
  }

  if (currentList.length > 0) {
    blocks.push(...currentList);
  }

  return blocks.slice(0, 90);
}

function createNotionPage(title, blocks) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      parent: { page_id: PARENT_PAGE_ID },
      properties: { title: { title: [{ text: { content: title } }] } },
      children: blocks
    });

    const options = {
      hostname: 'api.notion.com',
      path: '/v1/pages',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${NOTION_KEY}`,
        'Notion-Version': '2025-09-03',
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const result = JSON.parse(body);
          if (result.id) {
            resolve(result.id);
          } else {
            console.log(`❌ ${title}:`, result.message || result);
            resolve(null);
          }
        } catch (e) {
          console.error(`❌ Parse error for ${title}:`, e.message);
          resolve(null);
        }
      });
    });

    req.on('error', (e) => {
      console.error(`❌ Request error for ${title}:`, e.message);
      resolve(null);
    });

    req.write(data);
    req.end();
  });
}

async function main() {
  console.log('📚 Starting batch creation of Notion pages...\n');
  
  const files = fs.readdirSync(DOCS_DIR)
    .filter(f => f.endsWith('.md'))
    .sort();

  let success = 0;
  let failed = 0;

  for (const file of files) {
    const title = file.replace('.md', '');
    const filePath = path.join(DOCS_DIR, file);
    const content = fs.readFileSync(filePath, 'utf8');
    
    process.stdout.write(`📄 ${file}... `);
    
    const blocks = markdownToNotionBlocks(content);
    
    if (blocks.length > 0) {
      const result = await createNotionPage(title, blocks);
      if (result) {
        console.log(`✅ (${result.slice(0, 8)}...)`);
        success++;
      } else {
        failed++;
      }
    }

    await delay(300);
  }

  console.log(`\n🎉 Done! Success: ${success}, Failed: ${failed}`);
}

main().catch(console.error);
