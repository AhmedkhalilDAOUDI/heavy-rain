// The same night, from four other people who saw it. Same g.* functions as story.js.
// They open once Vicent's story has been finished. An option's `note` is something Lisa notices.
(() => {
  const Tales = typeof module !== 'undefined' ? require('./story.js') : Story;
  const V = 'VICENT', L = 'LISA', E = 'EDITH', N = 'NIKO', HAT = 'THE MAN IN THE HAT', COAT = '#d9a02f', GHOST = '#d5e0e6';

  /* ================= LISA ================= */
  const lisa = {
    name: 'Lisa', tag: 'the barmaid', asks: 'What does Lisa do?',
    recap: () => ({ from: 'notes', head: 'What she noticed', empty: 'Nothing. She was at work.' }),
    endings: {
      named: { title: 'I’d have sent you home', line: 'Lisa died knowing exactly who he was.' },
      kept: { title: 'The last lie was hers', line: 'Lisa knew, and she never told him.' },
      almost: { title: 'It’ll come to me', line: 'Lisa died with his name on the tip of her tongue.' },
    },
    chapters: [
      { id: 'before', title: 'A Month Earlier', async run(g) {
        g.rain(0, true); g.scene('duo', { place: 'window', left: 'daniel', right: 'lisa', offShift: true, smile: 1 }); g.music('bar');
        await g.n('My name’s Lisa, and I’m going to tell you about two Fridays.');
        await g.n('The first one was dry. It hadn’t rained in weeks, and people were complaining about it, because people will.');
        await g.n('I’d finished my shift. I was at the table by the window with my shoes off, and a man asked me if the other chair was taken.');
        await g.say(L, '“Only by my feet.”');
        await g.say('DANIEL', '“They can stay,” he said, and sat down next to them.');
        await g.n('Good suit, hair tied back. He said his name was Daniel, and he said it a bit too quickly.');
        const first = await g.choose([
          { id: 'hands', t: 'Look at his hands.', note: 'Daniel had a pale band where a ring would go.' },
          { id: 'eyes', t: 'Look at his eyes.', note: 'Daniel’s eyes were green. Both of them.' },
          { id: 'voice', t: 'Listen to his voice.', note: 'Daniel waited a moment before he answered things.' },
        ]);
        await g.n({ hands: 'Lovely hands. There was a pale band on one finger. I’ve been a barmaid six years, I know what that is. I decided it was a tan.',
          eyes: 'Green. Both of them. He looked at me as if somebody had just switched me on.',
          voice: 'He had a way of waiting before he answered. I thought it was manners.' }[first]);
        await g.say(L, '“I should tell you, I don’t drink with strangers.”');
        await g.say('DANIEL', '“Then we’ve a problem.”');
        await g.n('He had that one ready. He’d used it before, you could see the polish on it. I laughed anyway.');
        await g.say(L, '“Is there someone?”');
        await g.wait(900);
        await g.say('DANIEL', '“No one.”');
        g.art({ outside: COAT });
        const second = await g.choose([
          { id: 'window', t: 'Look out of the window.', note: 'There was a woman across the road that night, watching the glass.' },
          { id: 'him', t: 'Look at him.', note: 'Daniel saw something outside, and touched the left side of his face.' },
          { id: 'gin', t: 'Finish the gin.' },
        ]);
        await g.n({ window: 'There was a woman across the road in a yellow coat, standing very still. I thought she was waiting for a bus. There’s no bus on that road.',
          him: 'He’d seen something over my shoulder. He touched the left side of his face. Then he smiled, and I forgot to turn round.',
          gin: 'It was good gin and he was paying. I had my priorities.' }[second]);
        g.art({ outside: '' });
        await g.n('He left at one. He kissed my hand and said he’d be back on Friday. It was a cold night and he’d no gloves on, and his hands were warm. I remember that.');
        g.sfx('thunder'); g.lightning();
        await g.n('Outside, a car pulled away too fast. And then, after all those weeks, it started to rain.');
        g.rain(null); await g.wait(1200);
      } },
      { id: 'tonight', title: 'The Second Friday', async run(g) {
        const S = g.s;
        g.rain(null, true); g.scene('room'); g.music('bar');
        await g.n('He didn’t come back that Friday, or the next one. And it’s rained ever since. I’m not saying the two are connected.');
        await g.n('Four weeks on, the door flew open and a man blew in. Long hair, black coat, dark glasses, at ten at night. Edith shouted that he was off the TV.');
        await g.n('Edith shouts at everybody. Last week she called the postman Walter.');
        g.scene('talk', { smile: 1, glasses: true, syrup: true });
        await g.n('I love a mystery. I went straight over.');
        await g.say(L, '“Excuse me, sir, but your face is very familiar to me. Are you a singer? Because I’m sure I’ve seen you somewhere on the TV.”');
        await g.wait(900);
        await g.say(V, '“My name is Vicent. I’m a runaway.”');
        const meet = await g.choose([
          { id: 'nice', t: '“Nice to meet you, Vicent. I’m Lisa.”' },
          { id: 'met', t: '“Have we met?”', note: 'She asked Vicent if they’d met. He never said no.' },
          { id: 'watch', t: 'Think about how long that took him.', note: 'Vicent waited before he answered, too.' },
        ]);
        if (meet === 'nice') await g.n('He said my name back to me, very quietly, as if he was putting it back where he’d found it.');
        if (meet === 'met') { await g.say(V, '“I think I’d remember.”'); await g.n('Which isn’t a no. I noticed it wasn’t a no.'); }
        if (meet === 'watch') await g.n('There was that wait again. Again? I thought. What do I mean, again?');
        await g.say(L, '“Are you going to take those off? It’s dark out, and you’re indoors.”');
        await g.say(V, '“You first.”');
        await g.say(L, '“I’m not wearing any.”');
        await g.say(V, '“Then we’ve a problem.”');
        await g.n('Something ran across the back of my mind, very small and very quick, like a mouse in a kitchen.');
        const mouse = await g.choose([
          { id: 'chase', t: 'Go after it.', note: '“Then we’ve a problem.” Two men, one joke.' },
          { id: 'again', t: '“Say that again.”', note: 'He wouldn’t say his own joke twice.' },
          { id: 'pour', t: 'Pour him another.' },
        ]);
        if (mouse === 'chase') await g.n('I’d heard that before. It had been round the block, that joke. It had been round this block.');
        if (mouse === 'again') { await g.say(V, '“Say what?”'); await g.n('He’d gone the colour of the ceiling.'); }
        if (mouse === 'pour') await g.n('I let it go. You hear a lot of jokes in here, and there are only about six.');
        await g.say(V, '“Aren’t you afraid of me?”');
        await g.say(L, '“No. I’ve no reason to be.”');
        await g.n(S.notes.length > 1 ? 'I was going to say something else. I was going to say, do you know a man called Daniel?' : 'I was going to say something else. I think I was going to offer him some crisps.');
        g.music(null, 0.3); g.sfx('farshot'); g.shake(0.3); g.art({ smile: 0 });
        await g.wait(1300);
      } },
      { id: 'knife', title: 'First Time Using It', async run(g) {
        g.rain(null, true); g.scene('talk', { smile: 0, glasses: true, syrup: true }); g.sfx('glass'); g.sfx('shot'); g.shake(1);
        await g.n('The window came in. I’d like to tell you I was brave. I was mostly noise.');
        await g.say(V, '“You are safe with me.”');
        const hand = await g.timed(6, [
          { id: 'hold', t: 'Take the hand he’s holding out.', note: 'His hand was warm. She knew that hand.' },
          { id: 'pull', t: 'Pull away.', note: 'She pulled her hand back before she knew why.' },
          { id: 'bag', t: 'Reach for the bag under the counter.' },
        ]);
        await g.n({ hold: 'It was warm. A cold night, no gloves, and it was warm. The mouse ran back the other way.',
          pull: 'He’d touched me for one second and I’d snatched it back like it was the stove. My hand knew something, and it wasn’t telling me.',
          bag: 'It’s where I keep my keys, my lipstick and my kitchen knife.',
          late: 'I just stood there with my hand in his, like a girl waiting to be asked to dance.' }[hand]);
        g.sfx('door'); g.sfx('hit'); g.scene('break', { cut: true }); g.shake(1);
        await g.n('Five of them, all shouting, and not in English. He understood every word. I saw him do it.');
        g.sfx('shot'); g.sfx('glass');
        await g.say(HAT, '“We found ya, Vicent the silver eye!”');
        g.music('fight', 0.4); g.scene('chair', { num: 5, hold: false, cut: true }); g.sfx('hit'); g.shake(0.7);
        await g.n('He hit the first one with a chair. He was smiling. I’ll be honest with you, so was I.');
        await g.n('Then I saw the one behind him, with the gun up.');
        const act = await g.timed(4.5, [
          { id: 'shout', t: 'Shout.' }, { id: 'stab', t: 'The knife.' }, { id: 'bottle', t: 'Grab a bottle.' },
        ]);
        g.sfx('knife'); g.scene('knife', { num: 4, cut: true }); g.shake(0.5);
        await g.n({ shout: 'I shouted. Nobody has ever listened to a barmaid. So I used the knife.',
          stab: 'People think you have to decide to do it. You don’t. It was in my hand, and then it was in him.',
          bottle: 'I reached for a bottle, and when I looked, what I had was the knife. Well, then.',
          late: 'I froze for about a second. Then the knife was in him, and I wasn’t frozen any more.' }[act]);
        await g.say(V, '“What the hell is a kitchen knife doing in a bar?!”');
        await g.say(L, '“‘Thanks for saving my ass’ wouldn’t hurt anybody!”');
        const feel = await g.choose([
          { id: 'good', t: '“First time I’ve used it. It feels good, though.”' },
          { id: 'thieves', t: '“There are a lot of thieves in this city at night.”' },
          { id: 'look', t: 'Look at the knife.' },
        ]);
        await g.n({ good: 'He laughed. For one second we were two people having the best night of our lives.',
          thieves: 'He laughed. I meant it as a fact, but he took it personally.',
          look: 'It was my good knife. I do onions with it. I remember thinking I’d never be able to use it for onions now.' }[feel]);
        g.scene('run', { num: 3, cut: true });
        await g.n('There was a boy with them. He couldn’t have been twenty. He looked at the knife, and he looked at me, and he ran. Good, I thought. Go home.');
        g.music(null, 0.2); g.scene('guns', { num: 2, cut: true }); g.sfx('heart');
        await g.n('Then it went quiet, and there were two guns up, and I was standing behind Vicent, because that was the safe place.');
        await g.wait(700);
        g.sfx('shot'); g.sfx('glass'); g.lightning(); g.shake(1); g.scene('shatter', { cut: true });
        await g.wait(1500);
        await g.n('One shot. I saw his glasses go. I thought, oh good. It missed.');
        g.scene('eyes', { glasses: false }); await g.wait(1200);
        await g.n(g.s.flags.eyes ? 'He turned round. One of his eyes was green. I knew that green.' : 'He turned round. One of his eyes was green.');
        await g.n('The other one was grey, and it was looking straight at me, and it looked so sorry.');
        await g.n('Then I noticed that I was sitting on the floor.');
      } },
      { id: 'lisarain', title: 'It’ll Come to Me', async run(g) {
        const S = g.s;
        g.rain(null, false); g.scene('street', { pair: true, relic: false }); g.music('rain', 3); await g.wait(1200);
        await g.n('There were two more shots, I think. I wasn’t really following it by then. He carried me outside.');
        g.scene('embrace', { smile: 0, lisaEyes: 1, kiss: false });
        await g.say(V, '“I’ve been held up in this city for a while, because of the rain.”');
        await g.say(L, '“Oh. So as soon as it stops raining, you leave.”');
        await g.say(V, '“I hope the rain never stops.”');
        await g.say(L, '“What..?”');
        await g.say(V, '“If it goes on, I can stay here forever.”');
        g.art({ smile: 1 }); await g.n('It was a good line. I laughed, and that was a mistake, because laughing had stopped working.'); g.art({ smile: 0 });
        let knows = S.notes.length >= 3;
        if (!knows) {
          await g.say(L, '“I do know you from somewhere, you know. It’s been bothering me all night.”');
          await g.wait(900);
          await g.say(V, '“I just have that kind of face.”');
          const think = await g.choose([{ id: 'think', t: 'Think. Where?' }, { id: 'let', t: 'Let it go.' }]);
          knows = think === 'think' && S.notes.length === 2;
          if (think === 'think' && !knows) await g.n('I went looking for it. There were a lot of Fridays in there, and they all had the lights off.');
        }
        if (!knows) {
          await g.say(L, '“It’ll come to me.”');
          await g.n('It very nearly did. There was a window in it, and gin, and somebody laughing. I think it was me.');
          await g.say(V, '“It’s stopped hurting, hasn’t it?”');
          await g.n('It had, actually. I thought that was nice of it.');
          g.art({ lisaEyes: 0 }); g.sfx('heart'); g.music('after', 4); await g.wait(1800);
          await g.n('I’ve always been terrible with faces. Names as well.');
          return g.end('almost');
        }
        g.sfx('heart'); await g.wait(900);
        await g.n('And then it came. The hand, the joke, the wait before the answer. It came the way a name does, once you’ve stopped looking for it.');
        await g.n('Hello, Daniel.');
        const last = await g.choose([
          { id: 'name', k: 'truth', t: '“Daniel.”', set: 'named' },
          { id: 'keep', k: 'lie', t: 'Say nothing. Let him think he got away with it.' },
        ]);
        if (last === 'name') {
          g.music(null, 3); await g.wait(1200);
          await g.n('I’ve never seen a face do that. All the lines he had ready just went out of it.');
          await g.say(V, '“How long have you known?”');
          await g.say(L, '“About a minute.”');
          if (S.flags.window) await g.say(L, '“There was a woman across the road that night. I thought she was waiting for a bus.”');
          else await g.say(V, '“There was a woman across the road that night. She saw us through the glass.”');
          await g.say(V, '“Dianna,” he said. “We were engaged.”');
          await g.say(L, '“I asked you if there was someone.”');
          await g.say(V, '“I know.”');
          await g.say(L, '“I’d have sent you home to her, you idiot.”');
          g.rain(0); await g.wait(2400);
          await g.n('It stopped raining. I’d have liked to point that out, but I was tired.');
          await g.n('He bent down to kiss me. I put my hand up, and he stopped.');
          await g.n('Then I looked at the grey eye, because I thought that somebody should, and I went on looking at it for as long as I could.');
          g.art({ lisaEyes: 0 }); g.sfx('heart'); await g.wait(1800);
          return g.end('named');
        }
        await g.n('I could have said it. I had it right there in my mouth.');
        await g.n('But then he’d have told me how sorry he was, and I’d have had to lie there and listen to it.');
        await g.say(L, '“I’m glad I met you tonight.”');
        await g.n('Tonight, I said, very clearly. I watched it go in.');
        g.art({ kiss: true, lisaEyes: 0 }); g.sfx('heart'); g.music('after', 4); await g.wait(2400);
        await g.n('He kissed me. He’d never be quite sure what I’d meant by it. He had the rest of his life to wonder, and I don’t believe he ever slept.');
        await g.end('kept');
      } },
    ],
  };

  /* ================= EDITH ================= */
  const edith = {
    name: 'Edith', tag: 'the old woman', asks: 'What does Edith do?',
    recap: () => ({ from: 'withheld', head: 'What she could have said', empty: 'She said it all. Nobody listens to a woman of ninety-one.' }),
    endings: {
      posted: { title: 'Delivered', line: 'Edith gave the letter to Dianna’s father.' },
      returned: { title: 'You dropped this', line: 'Edith gave the letter back to Vicent.' },
      mercy: { title: 'Side pocket', line: 'Edith still has the letter.' },
    },
    chapters: [
      { id: 'pen', title: 'The Pen', async run(g) {
        g.rain(0, true); g.scene('duo', { place: 'window', left: null, right: 'edith' }); g.music('bar');
        await g.n('I’m ninety-one. I’ve had the same chair in the Magpie since 1961. The one next to it was Walter’s. Nobody sits in it. Nobody’s been told not to, they just don’t.');
        await g.n('The thing about ninety-one is that you’re furniture. You can look at anybody for as long as you like.');
        await g.n('A month ago I was looking at our Lisa. She’d finished her shift and she was at the window table with a fella, laughing like a drain. Good, I thought. About time.');
        await g.n('Then I went out for my cigarette. I’m allowed one. And there was a girl across the road, in a yellow coat.');
        g.rain(0, false); g.scene('duo', { place: 'street', left: 'girl', right: 'edith', leftIs: 'THE GIRL' }); g.music('her', 3);
        await g.say('THE GIRL', '“Excuse me. The man in the window. Is he with somebody?”');
        const ask = await g.choose([
          { id: 'told', k: 'truth', t: '“He’s with our Lisa. I’m sorry, love.”', un: '“He’s with our Lisa. I’m sorry, love.”' },
          { id: 'blind', k: 'lie', t: '“Couldn’t say. My eyes are bad.”' },
          { id: 'smoke', k: 'silent', t: 'Offer her the cigarette.' },
        ]);
        if (ask === 'told') await g.say('THE GIRL', '“Thank you,” she said. “Everybody else has been so kind about it.”');
        if (ask === 'blind') await g.n('She looked at me. My eyes are perfect, and she could see that they were.');
        if (ask === 'smoke') await g.n('She took it. She didn’t smoke, you could tell by the way she held it. Like somebody else’s baby.');
        await g.say('THE GIRL', '“Have you got a pen?”');
        await g.n('I’d the one for the bingo. She wrote a letter on the bonnet of her car, one page, and she never stopped once to think.');
        await g.say('THE GIRL', '“I always apologise,” she said. “It’s quicker.”');
        await g.n('Then she got her keys out.');
        const keys = await g.timed(7, [
          { id: 'take', k: 'truth', t: '“Give me those keys.”', un: '“Give me those keys.”' },
          { id: 'brandy', t: '“Come in. I’ll get you a brandy.”' },
          { id: 'mind', t: '“Mind how you go.”' },
        ]);
        if (keys === 'take') await g.n('I got hold of them, too. She took my hand off them one finger at a time, ever so gently.');
        if (keys === 'brandy') await g.say('THE GIRL', '“I’d only have to come out again,” she said.');
        if (keys === 'mind') await g.n('Mind how you go. That’s what I said to her. I’ve been over it and over it, and that is what I said.');
        if (keys === 'late') await g.n('I was still choosing my words when the car door shut. I used to be quick.');
        await g.n('She waved. She went round that corner far too fast, with my pen. And then it started to rain.');
        g.sfx('thunder'); g.lightning(); g.rain(null); await g.wait(1400);
        await g.n('I heard about the crash on the Sunday.');
      } },
      { id: 'telly', title: 'The Next Drawer Along', async run(g) {
        g.rain(null, true); g.scene('room'); g.music('bar'); g.sfx('door');
        await g.n('Four Fridays later, in he comes. Different hair, silly glasses, coughing like a sheep. I’d have known him in the dark.');
        await g.n('I stood up. I meant to say: you’re the man from the window.');
        g.sfx('lights'); await g.say(E, '“You’re the man on the TV!”');
        await g.n('That’s what came out. It does that, at my age. You go to the drawer you want, and you open the next one along.');
        await g.n('They all looked at him. Then they all looked at me. Then they went back to their drinks, and Lisa went straight over to him, smiling.');
        await g.n('I waved my empty glass about until she came.');
        g.scene('duo', { place: 'window', left: 'lisa', right: 'edith', smile: 1 });
        await g.say(L, '“Same again, Edith?”');
        const tell = await g.choose([
          { id: 'daniel', k: 'truth', t: '“That’s your Daniel, that is.”', un: '“That’s your Daniel, that is.”' },
          { id: 'careful', k: 'silent', t: '“Mind that one, love.”' },
          { id: 'same', k: 'lie', t: '“Same again.”' },
        ]);
        if (tell === 'daniel') { await g.say(L, '“Daniel had lovely manners, and no price on his head.” She patted my hand. “You called the postman Walter last week.”'); await g.n('I had. It was the walk.'); }
        if (tell === 'careful') await g.say(L, '“I mind all of them,” said Lisa. “It’s the job.”');
        if (tell === 'same') await g.n('It was only half past ten. I thought, there’s time. I’ll tell her when she brings it.');
        g.scene('duo', { place: 'window', left: null, right: 'edith', asleep: true });
        await g.n('So I shut my eyes and let my mouth hang open. People will say anything in front of an old woman who’s asleep.');
        await g.n('I heard her ask him if there was someone. And I heard how long it took him.');
        g.art({ asleep: false });
        await g.n('Right, I thought. Up you get, Edith. Say it properly this time.');
        const up = await g.choose([
          { id: 'stand', t: 'Stand up.' }, { id: 'practise', t: 'Practise it once more.' }, { id: 'port', t: 'Finish the port first.' },
        ]);
        await g.n({ stand: 'I got as far as my feet.', practise: 'You’re the man from the window. You’re the man from the window. I had it. I really had it.',
          port: 'It was a good port. I’ve thought about that port a great deal.' }[up]);
        g.music(null, 0.3); g.sfx('farshot'); g.shake(0.3); await g.wait(1300);
      } },
      { id: 'under', title: 'Under the Table', async run(g) {
        const T = g.s.flags;
        g.rain(null, true); g.sfx('glass'); g.sfx('shot'); g.shake(1); g.scene('legs');
        await g.n('I was under the table before the glass had finished falling. I was five in the Blitz. You don’t lose it.');
        g.sfx('door'); g.sfx('hit'); g.shake(0.8);
        await g.n('You can tell a lot from the knees down. Ten feet came in.');
        g.sfx('shot'); g.sfx('glass'); await g.say(HAT, '“We found ya, Vicent the silver eye!”');
        g.music('fight', 0.4); g.sfx('hit');
        await g.n('Vicent’s were the pointed ones. They danced about. I’ll say this for the man, he can use a chair.');
        await g.n('And there was one pair behind him that didn’t move at all. When the boots go still, that’s the one with the gun.');
        const act = await g.timed(5, [
          { id: 'behind', t: '“Behind you!”' }, { id: 'stick', t: 'Hook his ankle with Walter’s stick.' }, { id: 'ashtray', t: 'Throw the ashtray.' },
        ]);
        g.sfx('knife'); g.shake(0.4);
        await g.n({ behind: 'He didn’t hear me. Lisa did.',
          stick: 'I got him a good one. He looked down to see what it was, and that’s when Lisa stabbed him.',
          ashtray: 'It missed him by a yard and hit the fruit machine, which paid out. He turned round to look. That was all she needed.',
          late: 'I’d got as far as breathing in. Then there were Lisa’s sensible shoes, and his knees went.' }[act]);
        await g.n('Then a pair of trainers, going the other way. A boy. He saw me under there, and he stopped.');
        const boy = await g.timed(6, [
          { id: 'go', t: '“Go on, love. Run.”' }, { id: 'shush', t: 'Put a finger to your lips.' }, { id: 'reach', t: 'Hold out your hand.' },
        ]);
        await g.n({ go: 'He said thank you. Somebody brought that boy up.', shush: 'He did the same back to me. Then he went.',
          reach: 'He took it. His was freezing. Then somebody shouted, and he went.', late: 'I didn’t know what to say to him either. He went.' }[boy]);
        g.music(null, 0.2); g.scene('guns', { num: 2, cut: true }); g.sfx('heart');
        await g.n('Then nobody moved, and that was worse.'); await g.wait(600);
        g.sfx('shot'); g.sfx('glass'); g.shake(1); g.scene('shatter', { cut: true }); await g.wait(1400);
        await g.n('One shot. A bit of dark glass came skating over the floor and stopped by my hand.');
        g.scene('table', { num: 1, hold: false, cut: true }); g.sfx('shot'); g.sfx('hit'); g.shake(0.7); await g.wait(700); g.sfx('shot'); g.art({ num: 0 });
        await g.n('And then two more, and that was the lot of them.');
        g.rain(null, false); g.scene('street', { pair: true, relic: false }); g.music('her', 3);
        await g.n('When I came out from under there, he was carrying her into the rain. Something had fallen out of his coat.');
        await g.letter();
        await g.n('I knew the handwriting, because I’d watched it. I knew the ink, because it was mine.');
        await g.n(T.told ? 'That woman. She’d been too polite to say the name, and I’d been the one who gave it to her.' : 'That woman. That was our Lisa, lying out there, and nobody in the world knew it but him and me.');
      } },
      { id: 'handbag', title: 'What I Did With It', async run(g) {
        g.rain(null, true); g.music('after', 3); g.scene('duo', { place: 'window', left: null, right: 'edith' });
        await g.n('Lisa died out there. They told me in the morning, as if I might not have noticed.');
        await g.n('I had the letter in my handbag for two days. It’s a heavy thing, one page.');
        await g.n('There were two men it could belong to. And there was me.');
        const who = await g.choose([
          { id: 'back', t: 'Take it back to Vicent.' }, { id: 'father', t: 'Give it to the girl’s father.' }, { id: 'keepit', t: 'Leave it in the handbag.' },
        ]);
        if (who === 'back') {
          g.rain(null, false); g.scene('duo', { place: 'street', left: 'vicent', right: 'edith', glasses: false });
          await g.n('He was sitting on a kerb, not very far from the bar. No glasses. Still coughing.');
          await g.say(E, '“You dropped this.”');
          await g.say(V, '“Did you read it?”');
          await g.say(E, '“I lent her the pen.”');
          await g.wait(900);
          await g.say(V, '“I gave her the reason,” he said.');
          const words = await g.choose([
            { id: 'should', k: 'truth', t: '“You should have told Lisa.”', un: '“You should have told Lisa.”' },
            { id: 'comein', t: '“Come in out of the rain.”' },
            { id: 'wave', t: '“She waved, you know. When she drove off.”' },
          ]);
          if (words === 'should') await g.say(V, '“Yes,” he said. That was all. I’d been ready for more of a fight.');
          if (words === 'comein') await g.say(V, '“It follows me,” he said. “I’d only be bringing it in.”');
          if (words === 'wave') await g.n('He put his hand over the grey eye, very lightly, as if there was somebody in there who shouldn’t have to hear that.');
          await g.n('They found him not long after. The letter was in his inside pocket, on the left. It was the only dry thing on him.');
          await g.n('I went to that funeral as well. Somebody has to.');
          return g.end('returned');
        }
        g.scene('duo', { place: 'window', left: 'father', right: 'edith', leftIs: 'HER FATHER' });
        await g.n('Her father came on the third day. A big man, and it had all gone out of him. He sat down in Walter’s chair, and I let him.');
        if (who === 'father') {
          await g.say(E, '“I’ve something of yours.”');
          await g.n('He read it with his finger under the words. He got as far as the eye, and the finger stopped.');
          await g.say('HER FATHER', '“She asked him to,” he said.');
          await g.say(E, '“She did.”');
          await g.say('HER FATHER', '“I sent five men.”');
          const kind = await g.choose([
            { id: 'honest', k: 'truth', t: '“And there was a girl behind the bar.”', un: '“There was a girl behind the bar. Her name was Lisa.”' },
            { id: 'weren', k: 'lie', t: '“You weren’t to know.”' },
            { id: 'drink', k: 'silent', t: 'Push the port across to him.' },
          ]);
          if (kind === 'honest') { await g.say('HER FATHER', '“What was her name?”'); await g.say(E, '“Lisa.”'); await g.n('He wrote it down, on the back of the letter, so that he’d have to see it.'); }
          if (kind === 'weren') await g.say('HER FATHER', '“I could have asked,” he said.');
          if (kind === 'drink') await g.n('He drank it. We didn’t say anything for an hour. It’s the best conversation I’ve had since Walter.');
          g.rain(0.25, false); g.scene('grave'); await g.wait(1400);
          await g.n('They buried his daughter again, whole. He paid for Lisa’s the same morning, on the same hill.');
          await g.n('I stood between the two of them, so as not to have to choose.');
          return g.end('posted');
        }
        await g.say('HER FATHER', '“Was there a letter? She always left a letter.”');
        await g.say(E, '“No, love.”');
        await g.n('My eyes are perfect, and he couldn’t see that they were.');
        await g.say('HER FATHER', '“Somebody told me that you saw her, that night. Was she unhappy?”');
        const say = await g.choose([
          { id: 'was', k: 'truth', t: '“Yes. She was.”', un: '“Yes. She was unhappy.”' },
          { id: 'sang', k: 'lie', t: '“She was singing.”' },
          { id: 'pen2', k: 'silent', t: '“She borrowed my pen.”' },
        ]);
        if (say === 'was') await g.say('HER FATHER', '“Thank you,” he said. “Everybody else has been so kind about it.”');
        if (say === 'sang') await g.n('He smiled, and asked me what song. I said I didn’t know it, but it was a lovely one.');
        if (say === 'pen2') await g.say('HER FATHER', '“What for?” he said. “I didn’t ask,” I said. That bit was true.');
        await g.n('He went home believing that a thief took his daughter’s eye. It’s a clean thing to believe. A man can live on it.');
        await g.n('I’ve still got it. Handbag, side pocket. When I go, somebody will find it, and I’ll be well out of the way.');
        await g.end('mercy');
      } },
    ],
  };

  /* ================= NIKO ================= */
  const niko = {
    name: 'Niko', tag: 'the one who ran', asks: 'What does Niko do?',
    recap: () => ({ from: 'withheld', head: 'What he could have said', empty: 'Nothing. He said it.' }),
    endings: {
      owned: { title: 'He gave his name', line: 'Niko went back.' },
      unknown: { title: 'Unknown caller', line: 'Niko nearly went back.' },
      ran: { title: 'Fast runner', line: 'Niko is still going.' },
    },
    chapters: [
      { id: 'van', title: 'The Van', async run(g) {
        g.rain(null, true); g.music('rain'); g.scene('duo', { place: 'van', left: 'niko', right: 'anton', rightIs: 'ANTON' });
        await g.n('My name’s Niko. I was nineteen, and I was in the front of a van with four men and a flask of soup.');
        await g.n('The soup was my aunt’s. That’s how you know it’s a family business.');
        await g.say('ANTON', '“Five men, one eye,” said Anton. He had the hat, so he was in charge. “Nobody shoots him in the face.”');
        await g.n('Dianna was my cousin. She taught me to shoot, at tin cans, off my uncle’s wall. She let me win until I could win, and after that she never let me win again.');
        await g.n('And Vicent used to come on Sundays. He learned our language for her. He did all the voices when he told a joke. I liked him, is what I’m trying to say.');
        const ask = await g.choose([
          { id: 'hate', k: 'truth', t: '“She’d hate this.”', un: '“She’d hate this.”' },
          { id: 'afterwards', t: '“What do we do with him afterwards?”' },
          { id: 'fine', k: 'lie', t: '“I’m not nervous.”' },
        ]);
        await g.say('ANTON', { hate: '“She’s dead,” said Anton. “She doesn’t get a vote.”', afterwards: '“After what?” said Anton.', fine: '“Your soup is shaking,” said Anton.' }[ask]);
        await g.n('He gave me a gun. It was heavier than the one for the cans.');
        const load = await g.choose([
          { id: 'loaded', t: 'Load it.' }, { id: 'emptied', t: 'Leave it empty.' }, { id: 'seat', t: 'Slide it under the seat.' },
        ]);
        await g.n({ loaded: 'My hands did it by themselves. That was Dianna’s fault. She was a good teacher.',
          emptied: 'I put the bullets in the glovebox, with the mints.', seat: 'It went in next to an umbrella and somebody’s other shoe. Nobody saw.' }[load]);
        g.art({ outside: GHOST }); g.sfx('thunder'); g.lightning(); await g.wait(700);
        await g.n('There was a woman across the road, in all that rain, with no umbrella. I turned to see if Anton had seen her.');
        g.art({ outside: '' });
        await g.n('When I looked back, it was only a streetlight.');
        await g.say('ANTON', '“Now,” said Anton.');
        g.music(null, 0.4);
      } },
      { id: 'inside', title: 'Mind the Eye', async run(g) {
        const S = g.s;
        g.rain(null, true); g.sfx('farshot'); g.sfx('glass'); g.sfx('door'); g.scene('break', { cut: true }); g.shake(1);
        await g.n('Anton did the window first, to be polite. Then we were through the door and everybody was shouting, me included. I was shouting “mind the eye.” You try shouting that.');
        g.sfx('shot'); g.sfx('glass'); await g.say('ANTON', '“We found ya, Vicent the silver eye!”');
        g.music('fight', 0.4); g.scene('chair', { num: 5, hold: false, cut: true }); g.sfx('hit'); g.shake(0.7);
        await g.n('Pavel went in first, because Pavel always goes in first. Vicent hit him with a chair. Then he hit him with the same chair again, but less of it.');
        await g.n('He was smiling. He used to smile like that at cards.');
        g.sfx('knife'); g.scene('knife', { num: 4, cut: true }); g.shake(0.5);
        await g.n('Josef got round behind him. And the barmaid got round behind Josef.');
        g.scene('duo', { place: 'bar', left: 'vicent', right: 'niko', glasses: true });
        await g.n('And then Vicent saw me.');
        await g.say(V, '“Niko?” he said, in our language. “Does your mother know you’re here?”');
        const me = await g.timed(7, [
          { id: 'aim', t: S.flags.seat ? 'Point at him. It’s all you’ve got.' : 'Point the gun at him.' },
          { id: 'giveback', k: 'truth', t: '“Give her back, Vicent.”', un: '“Give her back, Vicent.”' },
          { id: 'maid', t: 'Look at the barmaid.' },
        ]);
        if (me === 'aim') await g.say(V, S.flags.seat ? '“That’s a finger,” he said.' : '“You’re holding it wrong,” he said. “She’d be furious.”');
        if (me === 'giveback') await g.say(V, '“I can’t,” he said. “I promised her.”');
        if (me === 'maid') await g.n('She had somebody else’s blood up to the elbow, and she was smiling at the knife.');
        if (me === 'late') await g.n('I just stood there with my mouth open, like you do at the dentist.');
        await g.n('Then the barmaid turned round and looked at me. She didn’t look angry. She looked like somebody making up her mind.');
        g.scene('run', { num: 3, cut: true });
        await g.n('So I ran. There was an old lady under a table. I remember her face better than anybody’s.');
        await g.n('I think Vicent waved. I think I waved back.');
      } },
      { id: 'box', title: 'Two Streets Away', async run(g) {
        g.rain(null, false); g.music(null, 1); g.scene('phone', { outside: '' });
        await g.wait(900); g.sfx('farshot');
        await g.n('I was two streets away when I heard it. One shot. Then nothing, for a long time. Then two, close together.');
        await g.n('There was a phone box. Somebody had forgotten to take it away. The light still worked.');
        g.lightning(); g.sfx('thunder'); g.scene('duo', { place: 'street', left: 'niko', right: 'ghost', rightIs: 'DIANNA' }); g.music('her', 2);
        await g.wait(900);
        await g.say('DIANNA', '“You always were fast,” said Dianna.');
        await g.n('She was standing on the kerb in the rain, and she was dry. Her left eye was shut.');
        await g.say(N, '“Are you real?”');
        await g.say('DIANNA', '“Do you want to argue, or do you want to be useful? There’s a girl back there who hasn’t done anything.”');
        let what = await g.choose([
          { id: 'call', t: 'Pick up the phone.' }, { id: 'come', t: '“Come with me.”' }, { id: 'runon', t: 'Run.' },
        ]);
        if (what === 'come') {
          await g.say('DIANNA', '“I can’t. He’s got my eye, and this is as far as it lets me go.” She looked at the phone box. “You can go anywhere.”');
          what = await g.choose([{ id: 'call', t: 'Pick up the phone.' }, { id: 'runon', t: 'Go anywhere.' }]);
        }
        if (what === 'runon') { await g.n('I looked at the phone for what felt like a long time. Then I did what I’m good at.'); return; }
        g.scene('phone', { outside: GHOST });
        await g.say('OPERATOR', '“Emergency. Which service?”');
        await g.n('I said ambulance. I said the Magpie. I said please, for some reason, several times.');
        await g.say('OPERATOR', '“And what’s your name, love?”');
        const name = await g.timed(9, [
          { id: 'mine', k: 'truth', t: '“Niko.”', un: '“My name’s Niko. I was there.”', set: 'owned' },
          { id: 'his', k: 'lie', t: '“Vicent.”', set: 'called' },
          { id: 'hang', k: 'silent', t: 'Hang up.', set: 'called' },
        ]);
        if (name === 'late') g.s.flags.called = true;
        await g.n({ mine: 'It’s a small word. I had to try it twice.', his: 'It was the first name I thought of. She read it back to me, and I said yes.',
          hang: 'I put it down very carefully, as if that made it better.', late: 'I stood there breathing. She said hello, hello, love? And I put it down.' }[name]);
      } },
      { id: 'leeds', title: 'Leeds', async run(g) {
        const F = g.s.flags, end = F.owned ? 'owned' : F.called ? 'unknown' : 'ran';
        const shop = o => g.scene('duo', { place: 'bakery', left: null, right: 'niko', ...o });
        if (end === 'owned') {
          g.rain(0.15, false); g.music('after', 3); g.scene('street', { pair: true, relic: false });
          await g.n('Then I walked back. It was a lot further than it had been.');
          await g.n('The ambulance took eleven minutes. She’d had about six.');
          await g.n('I sat down on the kerb next to them, with my hands where people could see them. Vicent looked at me. We didn’t say anything. The rain had nearly stopped.');
          g.rain(0, true); g.music('her', 3); shop(); await g.wait(900);
          await g.n('I got fourteen months. They put me in the kitchens.');
          await g.n('I’m a baker now, in Leeds. I told the man who owns the place all of it, at the interview. He said, can you do four in the morning? I said I’m up anyway.');
          await g.n('Sundays, I line up tin cans on the wall behind the shop. I throw stale rolls at them. I let myself win.');
          await g.n('I’m happier. I checked.');
        } else if (end === 'unknown') {
          g.rain(null, true); g.music('after', 3); shop(); await g.wait(900);
          await g.n(F.his ? 'The paper said that Vicent had made the call himself. People thought better of him for it. I’ve never known what to do about that.' : 'The paper said there had been a call, from a phone box, from a young man. They said they’d like to thank him.');
          await g.n('It took the ambulance eleven minutes, and she’d had about six. So it made no difference. I tell myself that most nights.');
          await g.n('I’m a baker now, in Leeds. The bread doesn’t ask you anything.');
          await g.n('But people do, on the phone, for the orders. “And what’s your name, love?” And every time, I have to wait a second.');
        } else {
          g.rain(null, true); g.music('after', 3); shop(); await g.wait(900);
          await g.n('I didn’t stop until Leeds. There was a train in the middle of it, but that’s how it felt.');
          await g.n('I read about her in a paper that somebody had left on a seat. Lisa. She had a name, and a mum.');
          await g.n('I’m a baker now. I’m happier. I say that to people quite a lot.');
          g.art({ outside: GHOST }); g.sfx('thunder'); g.lightning(); await g.wait(900);
          await g.n('Fridays, when it’s raining, there’s a woman under the streetlight across from the shop. She doesn’t come in. She isn’t angry. She just looks at the phone on the wall.');
          await g.n('I always put a loaf by for her. In the morning I give it to the birds.');
        }
        await g.end(end);
      } },
    ],
  };

  /* ================= HATIM ================= */
  const F_ = 'HER FATHER', B_ = 'MY BROTHER', W_ = 'MY WIFE';
  const hatim = {
    name: 'Hatim', tag: 'the gravedigger', asks: 'What does Hatim do?', sound: 'hatim-sound.js', // the only night with a recorded voice
    recap: () => ({ from: 'notes', head: 'What the crows brought him', empty: 'Nothing. They’d had a hard month too.' }),
    endings: {
      whole: { title: 'Nothing is lost', line: 'Hatim gave Dianna back her eye.' },
      beside: { title: 'Two feet to the left', line: 'Hatim buried them side by side, and told nobody.' },
      brother: { title: 'The smartest man in history', line: 'Hatim’s brother walked down to the gate.' },
    },
    chapters: [
      { id: 'hill', title: 'Good Company', async run(g) {
        g.rain(0, false); g.scene('hill', { ball: true }); g.music('hill', 2); await g.wait(900);
        await g.n('My name’s Hatim. I dig the graves, up on the hill.');
        await g.n('It’s good work. Nobody’s in a hurry, and I’ve never had a complaint.');
        g.sfx('crows');
        await g.n('And I’ve got the crows. I give them my crusts, and they go away and think about it, and they bring me something back.');
        await g.n('I hum while I dig. It’s a song called “The Day I Die”. It’s more cheerful up here than you’d think.');
        await g.n('There’s a basketball hoop on the back of the tool shed. That Friday was dry, and I’d time for one shot before I went home to my wife.');
        const shot = await g.timed(7, [
          { id: 'board', t: 'Off the backboard.' }, { id: 'clean', t: 'Nothing but net.' },
          { id: 'pass', t: 'Pass it to the crow.', note: 'A bottle top. For the assist.' },
        ]);
        if (shot === 'board' || shot === 'clean') g.sfx('hoop');
        await g.n({ board: 'In. My brother once explained to me why that works, and I missed the next nine.', clean: 'In. Eleven crows saw it, and not one of them will back me up.',
          pass: 'It let the ball go past, and gave me the look my wife gives me. But there was a bottle top on the wall in the morning.', late: 'I was thinking about my wife, and the ball rolled off down the hill. It happens more than you’d think.' }[shot]);
        g.scene('duo', { place: 'hill', left: 'hatim', right: null });
        await g.n('I should tell you about my brother. He’s the smartest human being in history. I’m not boasting. They’ve checked.');
        await g.n('And women worship him. I mean with candles. I’ve had widows ask me, at the graveside, if he was coming.');
        await g.n('Me, I liked science, at primary school. The teacher said that nothing is ever lost, it only turns into something else. I put my hand up and asked where it goes. I’ve been looking into it ever since.');
        g.sfx('thunder'); g.lightning(); g.rain(null); await g.wait(900);
        await g.n('Then it started to rain.');
        await g.n('On the Sunday, my brother rang me at four in the morning. A man had come to him with a letter, he said, and asked for something nobody had ever done.');
        await g.n('“What did you tell him?” I said. “I told him it would take an hour,” said my brother.');
      } },
      { id: 'trousers', title: 'The Stitching', async run(g) {
        g.rain(null, false); g.scene('hearse', { place: 'hill' }); g.music('hill'); g.sfx('engine'); await g.wait(700);
        await g.n('She came up the hill that week in my favourite car. Other men like a sports car. But nobody takes his hat off to a sports car.');
        await g.n('I always have a last look before I close the box. She was twenty-six. One eye was shut. The other was sewn shut, with the neatest stitching I’ve ever seen.');
        await g.n('I knew that stitching. He did my trousers for my wedding.');
        g.scene('duo', { place: 'hill', left: 'father', right: 'hatim', leftIs: F_ });
        await g.n('Her father came every day after that, and stood in the rain. In the fourth week, he spoke to me.');
        await g.say(F_, '“You closed the box,” he said. “Was she all there?”');
        const all = await g.choose([
          { id: 'missing', k: 'truth', t: '“No. Somebody had taken her eye.”', note: 'A pen from the bingo hall. It had been in a car crash.' },
          { id: 'asleep', k: 'lie', t: '“She looked like she was asleep.”' },
          { id: 'digging', k: 'silent', t: 'Go on digging.' },
        ]);
        await g.say(F_, { missing: '“I know,” he said. “I wanted to see if anybody would say it.”', asleep: '“With both eyes?” he said. So he knew.', digging: 'He watched me do a foot and a half. “I thought so,” he said.' }[all]);
        await g.say(F_, '“Who would do that to her?”');
        await g.n('I looked at my trousers.');
        const who = await g.choose([
          { id: 'mine', k: 'truth', t: '“My brother.”', note: 'A trouser button. The crows believed him.' },
          { id: 'only', k: 'lie', t: '“I only do the digging.”' },
          { id: 'whatif', k: 'silent', t: '“What would you do, if you knew?”' },
        ]);
        await g.say(F_, { mine: '“The one with the candles?” He patted my arm. “You’re tired, my friend. Go home.” Nobody ever believes he’s my brother.',
          only: '“Then I’ll ask the television,” he said.', whatif: '“Sell the boat,” he said.' }[who]);
        await g.n('That Thursday there was a man on the news, with a price on him. I told my wife all of it. I tell her everything. It saves time.');
      } },
      { id: 'outside', title: 'Across the Road', async run(g) {
        g.rain(null, false); g.scene('hearse', { place: 'bar' }); g.music('bar');
        await g.n('Fridays, the barmaid at the Magpie kept me two slices of tiramisu. One for me and one for my wife. Or both for my wife, depending on my wife.');
        await g.n('So I was parked across the road. Other people will tell you about that night, and not one of them will mention a hearse. Nobody does. They look at something else until it’s gone.');
        g.sfx('crows');
        await g.n('Crows don’t fly at night. There were eleven of them on the roof of that bar.');
        g.music(null, 1);
        await g.n('Then a van pulled up, and five men got out in the rain.');
        const act = await g.timed(5, [
          { id: 'horn', t: 'Lean on the horn.' }, { id: 'beam', t: 'Put the headlights on them.' },
          { id: 'step', t: 'Get out of the car.', note: 'A bit of dark glass, off somebody’s fancy old spectacles.' },
        ]);
        if (act === 'horn') { g.sfx('horn'); await g.wait(700); }
        await g.n({ horn: 'It plays one long, low note. The man in front took his hat off to me, out of habit. Then he put it back on, and shot the window.',
          beam: 'They all stood there in the light with their heads bowed. People do. Then the one in the hat remembered what he’d come for.',
          step: '“Don’t you be a hero,” my wife always says. “I’ve only got the one of you.” I had one foot on the road when the window went.',
          late: 'I was looking at the crows. When I looked back, the window had gone.' }[act]);
        g.sfx('farshot'); g.sfx('glass'); g.lightning(); g.shake(0.6); await g.wait(500);
        g.music('fight', 0.4); g.scene('chair', { num: 5, hold: false, cut: true }); g.sfx('hit'); g.shake(0.6);
        await g.n('I saw him pick up the chair. I’ve finished Yakuza 0 four times, so I knew what came next. It’s my favourite game. But they always get up again, in the game.');
        g.music(null, 0.3); g.scene('hearse', { place: 'bar' });
        await g.n('A boy ran out, past my bonnet. Then one shot. Then nothing, for a long time.');
        g.sfx('crows'); g.lightning(); await g.wait(500);
        await g.n('Then two more, and all the crows went up at once.');
        g.scene('street', { pair: true, relic: false }); g.music('her', 3);
        await g.n('He carried her out. I’m not a doctor. But I looked at her, and I thought, six minutes. And the hospital’s fourteen.');
        const six = await g.choose([
          { id: 'engine', t: 'Start the engine anyway.' },
          { id: 'ring', t: 'Ring my brother.' },
          { id: 'dark', t: 'Switch off the headlights.', note: 'A hair slide. He took it to her mother.' },
        ]);
        await g.n({ engine: 'I opened the back. He looked at the car, and he looked at me, and he shook his head. He was right. You don’t put somebody in there who can still see it.',
          ring: 'I told him where the wound was. It went very quiet. It’s the only time I’ve ever heard my brother not know something.',
          dark: 'I love that car. But I didn’t want it to be the last thing she looked at.' }[six]);
        await g.n('So I took my hat off, and I waited. It was a bit less than six.');
        await g.n('There was a box on the end of the bar, afterwards, with my name on it. Two slices.');
      } },
      { id: 'pickmeup', title: 'Pick Me Up', async run(g) {
        g.rain(null, false); g.scene('hearse', { place: 'hill' }); g.music('hill', 3);
        await g.n('A few days later I went to fetch him, too, from a street not very far from the bar.');
        await g.n('There’s a show my wife and I love, Frieren. An elf lives for a thousand years, and she’s sorry that she never asked a man more questions while he was alive.');
        await g.n('So I asked my brother up to the hill.');
        g.scene('duo', { place: 'hill', left: 'brother', right: 'hatim', leftIs: B_, candles: true });
        await g.n('Some women came with him, at a respectful distance, with candles. In that rain. I don’t know how they do it.');
        const ask = await g.choose([
          { id: 'why', t: '“Why did you do it?”' }, ...(g.s.flags.ring ? [] : [{ id: 'work', t: '“Could he see out of it?”' }]), // on the phone was the only time he didn’t know something
          { id: 'knew', t: '“I knew your stitching.”', note: 'A needle, still threaded.' },
        ]);
        await g.say(B_, { why: '“She’d asked,” he said. “In writing. And there was nobody else who could.”', work: '“He shouldn’t have been able to,” he said. “He could. I don’t know why. Please don’t tell anybody that I said that.”',
          knew: 'He looked at my trousers, and his face went. “It’s the rain,” said the smartest man in history.' }[ask]);
        await g.n('Then we saw her father, down at the gate. He’d followed the car.');
        const end = await g.choose([
          { id: 'whole', k: 'truth', t: 'Give him what he came for.' },
          { id: 'beside', k: 'silent', t: 'Bury them together. Tell nobody.', note: 'A black button, off a good coat.' },
          { id: 'brother', k: 'truth', t: '“You tell him,” I say to my brother.' },
        ]);
        if (end === 'whole') {
          await g.n('It took my brother an hour. I opened the ground, and I closed the box again myself.');
          g.scene('duo', { place: 'hill', left: 'father', right: 'hatim', leftIs: F_ });
          await g.n('“She’s all there,” I told her father.');
          await g.say(F_, 'He took his time. “So is he your brother,” he said, “or isn’t he?”');
          g.rain(0); await g.wait(1500);
          await g.n('It stopped raining while I was filling her in. I know why rain stops. I was good at science. I took my hat off anyway.');
        }
        if (end === 'beside') {
          await g.n('I told her father that there was nothing to find. He looked at me for a long time, and he went home.');
          g.scene('hill', { open: true }); g.sfx('shovel');
          await g.n('Then I dug the last one again, in the dark, two feet to the left. So that he’s next to her, on the side where the eye should be.');
          await g.n('I don’t know if she’d want him there. I thought I’d let them discuss it. They’ve got the time.');
        }
        if (end === 'brother') {
          g.scene('hill', { gate: true, candles: true });
          await g.n('He’s explained the universe to kings. It took him four goes to say one sentence to that man.');
          await g.n('Her father hit him. Then he held on to him. They stood like that for so long that I went and looked at the hoop, because it was private.');
          g.scene('duo', { place: 'hill', left: 'brother', right: 'hatim', leftIs: B_ });
          await g.say(B_, '“How do you do this every day?” said my brother.');
          await g.n('“You go home afterwards,” I said.');
        }
        g.sfx('crows'); await g.wait(700);
        g.rain(end === 'whole' ? 0 : null, true); g.scene('supper'); await g.wait(900);
        await g.n('So I went home. My wife had taken the box out of the freezer, and there were two forks on the table.');
        await g.say(W_, '“Do you know what it means?” she said. “Tiramisu? It means ‘pick me up’.”');
        await g.n('“That’s what I do,” I said.');
        await g.n('“Have both,” I said. She pushed one across to me. I love my wife.');
        await g.wait(900); await g.end(end);
      } },
    ],
  };

  Object.assign(Tales.tales, { lisa, edith, niko, hatim });
  if (typeof module !== 'undefined') module.exports = Tales;
})();
