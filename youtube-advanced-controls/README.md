# YouTube Advanced Controls

O extensie Chrome care adaugă controale avansate pentru player-ul YouTube.

## Funcționalități

- **Viteză personalizată**: Controlează viteza de redare de la 0.25x până la 4x
  - Click stânga: ciclă prin vitezele presetate
  - Click dreapta: setează o viteză personalizată
  
- **Calitate preferată**: Setează calitatea dorită (144p - 4K/2160p)

- **Volum Boost**: Activează amplificarea volumului (+50%)

- **Shortcut-uri keyboard**:
  - `[` : Scade viteza cu -0.25x
  - `]` : Crește viteza cu +0.25x
  - `Shift + [` : Scade viteza cu -0.5x
  - `Shift + ]` : Crește viteza cu +0.5x

- **Salvare automată**: Preferințele sunt salvate în `chrome.storage.sync`

- **Interfață minimalistă**: Controale integrate discret în player, vizibile la hover

## Instalare

### Metodă 1: Load unpacked (dezvoltare)

1. Deschide Chrome și navighează la `chrome://extensions/`
2. Activează **Developer mode** (butonul din dreapta sus)
3. Click pe **Load unpacked**
4. Selectează folderul `youtube-advanced-controls`
5. Extensia este acum activă!

### Metodă 2: Chrome Web Store (producție)

1. Comprimă folderul într-un ZIP
2. Încarcă în [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Publică extensia

## Structura fișierelor

```
youtube-advanced-controls/
├── manifest.json      # Configurație extensie (Manifest V3)
├── content.js         # Script injectat în pagină
├── styles.css         # Stiluri pentru interfață
└── README.md          # Documentație
```

## Utilizare

### Control viteză

1. Dă click pe butonul cu viteza curentă (ex: `1.00x`)
2. Fiecare click schimbă viteza în ordine crescătoare
3. Pentru o valoare exactă, click dreapta și introdu valoarea dorită

### Control calitate

1. Click pe butonul de calitate
2. Ciclă prin opțiunile disponibile
3. Notă: YouTube poate limita calitățile disponibile în funcție de conexiune

### Volum Boost

1. Click pe iconița difuzorului
2. Se activează/dezactivează instantaneu
3. Butonul se colorează în roșu când e activ

## Tehnologii folosite

- **Manifest V3**: Ultima versiune de manifest Chrome
- **Content Scripts**: Injectare directă în DOM-ul YouTube
- **chrome.storage.sync**: Sincronizare setări între dispozitive
- **MutationObserver**: Detectare navigare SPA (Single Page Application)
- **CSS Modern**: Flexbox, backdrop-filter, animații

## Compatibilitate

- **Browser**: Google Chrome 88+
- **YouTube**: Versiunea desktop (www.youtube.com)
- **OS**: Windows, macOS, Linux

## Limitări cunoscute

1. **Calitate video**: YouTube nu permite schimbarea programatică a calității fără interacțiune UI. Extensia salvează preferința dar schimbarea efectivă necesită selecție manuală din meniul YouTube.

2. **Volum Boost**: Volumul maxim al browserului rămâne 100%. "Boost-ul" este indicativ și poate necesita ajustarea volumului sistemului.

3. **Mobile**: Extensia funcționează doar pe desktop. YouTube Mobile are o arhitectură diferită.

## Dezvoltare

### Debugging

1. Deschide `chrome://extensions/`
2. Găsește extensia și click pe **Inspect views: background page**
3. Verifică consolele pentru erori

### Modificare cod

1. Editează fișierele `.js` sau `.css`
2. La `chrome://extensions/`, apasă butonul de refresh lângă extensie
3. Reîncarcă pagina YouTube pentru a vedea schimbările

## Contribuție

Sent free to fork și submit pull requests pentru îmbunătățiri!

## Licență

MIT License - Folosește liber!

---

**Notă**: Această extensie este un proiect independent și nu este afiliată cu YouTube sau Google.
