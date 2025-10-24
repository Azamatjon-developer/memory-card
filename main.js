const EMOJIS = [
      "🍎","🍌","🍇","🍉","🍓","🍒",
      "🍍","🥝","🥑","🍑","🍋","🥥"
    ]; // 12 ta — 6 juftlik/12 juftlik uchun gridni o'zgartirish mumkin

    const boardEl = document.getElementById('board');
    const movesEl = document.getElementById('moves');
    const timerEl = document.getElementById('timer');
    const restartBtn = document.getElementById('restart');
    const shuffleBtn = document.getElementById('shuffle');

    const overlay = document.getElementById('overlay');
    const finalMoves = document.getElementById('final-moves');
    const finalTime = document.getElementById('final-time');
    const playAgain = document.getElementById('play-again');
    const closeOverlay = document.getElementById('close-overlay');

    // --- holat (state) ---
    let cards = []; // array of objects {id, symbol, matched}
    let firstCard = null;
    let secondCard = null;
    let lockBoard = false;
    let moves = 0;
    let matchedPairs = 0;
    let totalPairs = 0;
    let timerInterval = null;
    let secondsElapsed = 0;

    // --- yordamchi funksiyalar ---
    function shuffleArray(a){
      // Fisher-Yates
      for(let i=a.length-1;i>0;i--){
        const j = Math.floor(Math.random()*(i+1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function formatTime(sec){
      const m = Math.floor(sec/60).toString().padStart(2,'0');
      const s = (sec%60).toString().padStart(2,'0');
      return `${m}:${s}`;
    }

    function startTimer(){
      clearInterval(timerInterval);
      secondsElapsed = 0;
      timerEl.textContent = 'Time: 00:00';
      timerInterval = setInterval(()=>{
        secondsElapsed++;
        timerEl.textContent = 'Time: ' + formatTime(secondsElapsed);
      },1000);
    }
    function stopTimer(){
      clearInterval(timerInterval);
    }

    // --- karta yaratish ---
    function buildDeck(pairCount = 8){
      // pairCount: nechta juftlik (default 8 -> 16 karta)
      const symbols = shuffleArray(EMOJIS.slice()).slice(0, pairCount);
      const deck = [];
      symbols.forEach(sym=>{
        deck.push({id: generateId(), symbol: sym, matched:false});
        deck.push({id: generateId(), symbol: sym, matched:false});
      });
      shuffleArray(deck);
      return deck;
    }

    function generateId(){ return Math.random().toString(36).slice(2,9); }

    // --- UI uchun render ---
    function renderBoard(pairCount = 8){
      boardEl.innerHTML = '';
      cards = buildDeck(pairCount);
      totalPairs = pairCount;
      matchedPairs = 0;
      moves = 0;
      movesEl.textContent = 'Moves: 0';
      firstCard = secondCard = null;
      lockBoard = false;
      startTimer();

      // grid columns adjust: if pairCount > 8 use 6 columns, else 4 (handled by CSS media queries)
      cards.forEach(card=>{
        const el = document.createElement('div');
        el.className = 'card';
        el.dataset.id = card.id;
        el.innerHTML = `
          <div class="card-inner" aria-hidden="false">
            <div class="card-face card-back" aria-hidden="true">?</div>
            <div class="card-face card-front" aria-hidden="false">
              <div class="symbol" aria-hidden="false">${card.symbol}</div>
              <small aria-hidden="false">Juftlik toping</small>
            </div>
          </div>
        `;
        el.addEventListener('click', onCardClick);
        boardEl.appendChild(el);
      });
    }

    // --- o'yin logikasi ---
    function onCardClick(e){
      if(lockBoard) return;
      const cardEl = e.currentTarget;
      const id = cardEl.dataset.id;
      const cardObj = cards.find(c=>c.id===id);
      if(!cardObj || cardObj.matched) return; // allaqachon moslangan

      // agar birinchi yoki ikkinchi
      if(cardEl === firstCard) return; // bir xil kartani ikki marta bosmaslik

      flipCard(cardEl);

      if(!firstCard){
        firstCard = cardEl;
        return;
      }

      secondCard = cardEl;
      lockBoard = true;
      moves++;
      movesEl.textContent = 'Moves: ' + moves;

      const firstSymbol = getSymbolOfCard(firstCard);
      const secondSymbol = getSymbolOfCard(secondCard);

      if(firstSymbol === secondSymbol){
        // match!
        markMatched(firstCard, secondCard);
        resetTurn();
        matchedPairs++;
        if(matchedPairs === totalPairs){
          endGame();
        }
      } else {
        // not match -> small delay then unflip
        setTimeout(()=>{
          unflipCard(firstCard);
          unflipCard(secondCard);
          resetTurn();
        }, 800);
      }
    }

    function flipCard(cardEl){
      cardEl.classList.add('flipped');
    }
    function unflipCard(cardEl){
      cardEl.classList.remove('flipped');
    }
    function getSymbolOfCard(cardEl){
      return cardEl.querySelector('.symbol').textContent.trim();
    }
    function markMatched(a,b){
      const ida = a.dataset.id, idb = b.dataset.id;
      // update data model
      const ca = cards.find(x=>x.id===ida);
      const cb = cards.find(x=>x.id===idb);
      if(ca) ca.matched = true;
      if(cb) cb.matched = true;

      // small visual hint: keep flipped and slightly dim
      a.style.pointerEvents = 'none';
      b.style.pointerEvents = 'none';
      a.querySelector('.card-inner').style.boxShadow = "0 8px 26px rgba(43,47,58,0.08)";
    }
    function resetTurn(){
      [firstCard, secondCard] = [null, null];
      lockBoard = false;
    }

    function endGame(){
      stopTimer();
      // show overlay with stats
      finalMoves.textContent = moves;
      finalTime.textContent = formatTime(secondsElapsed);
      overlay.classList.add('show');
      overlay.setAttribute('aria-hidden','false');
    }

    // --- kontrollerlar ---
    restartBtn.addEventListener('click', ()=>{
      // default: 12 juftlik (so‘zga ko'ra an'anaviy), lekin biz o'lchamini 8 juftlik qilib olamiz
      renderBoard(8); // 8 juftlik -> 16 karta
    });

    shuffleBtn.addEventListener('click', ()=>{
      // oddiy aralashtirish: qayta render qilish
      renderBoard(totalPairs);
    });

    playAgain.addEventListener('click', ()=>{
      overlay.classList.remove('show');
      overlay.setAttribute('aria-hidden','true');
      renderBoard(totalPairs);
    });
    closeOverlay.addEventListener('click', ()=>{
      overlay.classList.remove('show');
      overlay.setAttribute('aria-hidden','true');
    });

    // --- boshlang'ich yuklash ---
    // default: 8 juftlik (16 ta karta). Agar ekran katta bo'lsa, CSS 6 ustun beradi.
    renderBoard(8);

    // accessibility: keyboard support (Enter yoki Space kartani ochadi)
    document.addEventListener('keydown', (e)=>{
      if(e.key === 'Enter' || e.key === ' '){
        const active = document.activeElement;
        if(active && active.classList.contains('card')){
          active.click();
        }
      }
    });

    // make cards focusable for keyboard
    function makeCardsFocusable(){
      const cardEls = document.querySelectorAll('.card');
      cardEls.forEach(c=> c.setAttribute('tabindex','0'));
    }
    // call after each render
    const originalRenderBoard = renderBoard;
    renderBoard = function(pairCount = 8){
      originalRenderBoard(pairCount);
      // slight delay to ensure DOM nodes are there
      setTimeout(makeCardsFocusable, 50);
    };
    // re-run initial render to attach focusability
    renderBoard(8);