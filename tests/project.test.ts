import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const root=process.cwd();
test('project is standalone and documentation links resolve',()=>{
 const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
 for(const version of Object.values({...pkg.dependencies,...pkg.devDependencies})) assert.ok(!String(version).startsWith('workspace:'));
 for(const name of ['README.md','PRD.md','ARCHITECTURE.md','ROADMAP.md','OPEN_SOURCE.md','RELEASE_ACCEPTANCE.md']){const text=fs.readFileSync(name,'utf8');for(const [,href] of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){if(!href)continue;if(/^https?:/.test(href)||href.startsWith('#'))continue;assert.ok(fs.existsSync(path.resolve(root,href)),href);}}
});
test('Windows launcher parses and rejects invalid tasks',()=>{
 const filename=path.join(root,'Run.ps1').replaceAll("'","''");
 const parsed=spawnSync('powershell.exe',['-NoProfile','-Command',`$tokens=$null; $errors=$null; [void][System.Management.Automation.Language.Parser]::ParseFile('${filename}',[ref]$tokens,[ref]$errors); if($errors.Count){exit 1}`]);assert.equal(parsed.status,0);
 const invalid=spawnSync('powershell.exe',['-NoProfile','-File','Run.ps1','-Task','unknown']);assert.notEqual(invalid.status,0);
});

test('README embeds local PNG screenshots of the workspace and report', () => {
  const readme = fs.readFileSync('README.md', 'utf8');
  const imagePaths = [...readme.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);
  for (const imagePath of ['docs/images/workspace.png', 'docs/images/report-review.png']) {
    assert.ok(imagePaths.includes(imagePath), imagePath);
    const image = fs.readFileSync(path.resolve(root, imagePath));
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', imagePath);
  }
});
