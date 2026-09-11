import re

with open('src/index.css', 'r', encoding='utf-8') as f:
    content = f.read()

# width changes
content = content.replace('--stage-max: 1920px;', '--stage-max: 100%;')
content = content.replace('--stage-max: 1760px;', '--stage-max: 100%;') # Just in case it was reverted to 1760px
content = content.replace('max-width: 480px;', 'max-width: 100%;')
content = content.replace('max-width: 560px;', 'max-width: 100%;')
content = content.replace('max-width: 640px;', 'max-width: 100%;')
content = content.replace('grid-template-columns: minmax(380px, 0.8fr) minmax(480px, 1.2fr);', 'grid-template-columns: minmax(440px, 1fr) minmax(520px, 1.4fr);')

# Fix logo container
old_logo = '''.analysis-logo-container {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: auto;
  margin-top: 45px;
  margin-bottom: auto;
  margin-left: 50px;
  padding: 40px 0;
  width: 100%;
}'''

new_logo = '''.analysis-logo-container {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: auto;
  margin-bottom: 20px;
  padding: 40px 0;
  width: 100%;
}'''
content = content.replace(old_logo, new_logo)

# Add card countdown
if '.card-countdown' not in content:
    content += '''

.card-countdown {
  margin-top: 16px;
  padding: 8px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--muted);
  font-size: 0.9rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
'''

with open('src/index.css', 'w', encoding='utf-8') as f:
    f.write(content)
