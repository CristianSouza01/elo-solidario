"""Teste de ponta a ponta do Elo Solidário com o Firebase falso.
Três contas: Ana (doa), Cris (recebe, entra pelo Google) e Bia (voluntária do transporte)."""
import asyncio, re, sys, subprocess, pathlib, json
from playwright.async_api import async_playwright

AQUI = pathlib.Path(__file__).resolve().parent
OUT = AQUI / 'shots'; OUT.mkdir(exist_ok=True)
ok = []; falhas = []
def check(cond, msg):
    (ok if cond else falhas).append(msg); print(('OK   ' if cond else 'FALHA ') + msg)

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', str(AQUI / 'site')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            ctx = await b.new_context(viewport={'width': 400, 'height': 860}, device_scale_factor=1, color_scheme='light')
            pg = await ctx.new_page()
            erros = []
            pg.on('pageerror', lambda e: erros.append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and erros.append(m.text))
            await pg.goto('http://127.0.0.1:8765/')
            await pg.wait_for_selector('.login')
            await pg.screenshot(path=str(OUT / '01-login.png'), full_page=True)
            check('Continuar com Google' in await pg.inner_text('#app'), 'tela de login mostra Google')

            async def act(a, **kw):
                sel = f'[data-act="{a}"]' + ''.join(f'[data-{k}="{v}"]' for k, v in kw.items())
                await pg.click(sel); await pg.wait_for_timeout(60)
            async def fill(i, v):
                await pg.fill('#' + i, v); await pg.wait_for_timeout(20)
            async def texto(): return await pg.inner_text('#app')
            async def sair():
                for _ in range(3):
                    if await pg.locator('[data-act="sair"]').count(): break
                    if await pg.locator('.modal').count(): await act('fecharModal'); continue
                    if await pg.locator('[data-act="voltar"]').count(): await act('voltar'); continue
                    await act('tab', v='vitrine')
                await act('sair'); await pg.wait_for_selector('.login')

            # 1. Ana cria conta com e-mail
            await act('set', k='modo', v='criar')
            await fill('email', 'ana@teste.com'); await fill('senha', '123')
            await pg.click('#fauth button[type=submit]'); await pg.wait_for_timeout(80)
            check('pelo menos 6' in await texto(), 'senha curta é recusada')
            await fill('senha', 'segredo1'); await pg.click('#fauth button[type=submit]')
            await pg.wait_for_selector('text=Seu perfil')
            await fill('nome', 'Ana'); await fill('bairro', 'tatuape')
            await act('set', k='papel', v='Quero doar'); await act('cadastrar')
            await pg.wait_for_selector('#vit .item')
            t = await texto()
            check('Olá, Ana' in t and 'TATUAPÉ' in t.upper(), 'perfil salvo com bairro reconhecido')
            await pg.screenshot(path=str(OUT / '02-vitrine.png'), full_page=True)

            # 2. Ana doa um item com foto
            await act('tab', v='doar')
            await pg.set_input_files('#foto', str(AQUI / 'foto.jpg'))
            await pg.wait_for_selector('.fprev img', timeout=5000)
            await fill('d_titulo', 'Jaqueta jeans adulto')
            await act('set', k='d_cat', v='Roupas'); await act('set', k='d_est', v='Bom')
            await fill('d_tam', 'M'); await fill('d_ponto', 'Metrô Tatuapé, saída norte')
            await act('tog', v='Sábado de manhã')
            await act('publicar'); await pg.wait_for_selector('.modal')
            check('Está na vitrine' in await texto(), 'item publicado')
            await act('ver', n='item'); await pg.wait_for_timeout(150)
            check(await pg.locator('.hero img').count() == 1, 'foto aparece na etiqueta do item')
            await pg.screenshot(path=str(OUT / '03-item-com-foto.png'), full_page=True)
            item_id = await pg.evaluate("Object.keys(__mockdb).find(k=>k.startsWith('items/')).split('/')[1]")
            await sair()

            # 3. Cris entra pelo Google e reserva
            await act('google'); await pg.wait_for_selector('text=Seu perfil')
            check(await pg.input_value('#nome') == 'Cris', 'nome do Google já vem preenchido')
            await fill('bairro', 'Mooca'); await act('cadastrar'); await pg.wait_for_selector('#vit .item')
            t = await texto()
            check('Jaqueta jeans adulto' in t and bool(re.search(r'a \d,\d km · Tatuapé', t)), 'vitrine mostra o item da Ana com distância')
            await pg.screenshot(path=str(OUT / '04-vitrine-cris.png'), full_page=True)
            await pg.click(f'[data-act="abrir"][data-id="{item_id}"]'); await pg.wait_for_timeout(100)
            await act('reservar', id=item_id); await pg.wait_for_selector('.code')
            codigo = (await pg.inner_text('.code b')).strip()
            check(bool(re.fullmatch(r'\d{4}', codigo)), f'Cris recebe o código {codigo}')
            await fill('msg', 'Oi Ana! Posso pegar sábado às 10h?'); await act('enviar', id=item_id); await pg.wait_for_timeout(120)
            check('Posso pegar sábado' in await texto(), 'mensagem enviada na conversa')
            await pg.screenshot(path=str(OUT / '05-reserva-codigo.png'), full_page=True)
            dono_le = await pg.evaluate(f"__mockdb['codigos/{item_id}'].receptor")
            await sair()

            # 4. Ana erra a senha, depois entra e confirma a entrega
            await fill('email', 'ana@teste.com'); await fill('senha', 'errada'); await pg.click('#fauth button[type=submit]'); await pg.wait_for_timeout(100)
            check('incorretos' in await texto(), 'senha errada mostra aviso')
            await fill('senha', 'segredo1'); await pg.click('#fauth button[type=submit]'); await pg.wait_for_selector('#vit')
            # Ana não pode ler o código
            pode = await pg.evaluate(f"firebase.firestore().doc('codigos/{item_id}').get().then(()=>'leu').catch(e=>e.code)")
            check(pode == 'permission-denied', 'doadora não consegue ler o código')
            await act('tab', v='sacola'); await act('set', k='sac', v='doados')
            await pg.click(f'[data-act="abrir"][data-id="{item_id}"]'); await pg.wait_for_timeout(150)
            check('Oi Ana!' in await texto(), 'doadora vê a mensagem do Cris')
            await act('ver', n='codigo', id=item_id)
            errado = str((int(codigo) + 1) % 10000).zfill(4)
            for d in errado: await act('tecla', v=d)
            await act('confirmar', id=item_id); await pg.wait_for_timeout(150)
            check('Código incorreto' in await texto(), 'código errado é recusado pelo servidor')
            await pg.screenshot(path=str(OUT / '06-codigo-errado.png'), full_page=True)
            for d in codigo: await act('tecla', v=d)
            await act('confirmar', id=item_id); await pg.wait_for_selector('text=Doação concluída')
            check(True, 'código certo conclui a doação')
            await pg.screenshot(path=str(OUT / '07-concluida.png'), full_page=True)
            await sair()

            # 5. Cris avalia
            await act('google'); await pg.wait_for_selector('#vit')
            await act('tab', v='sacola'); await pg.click(f'[data-act="abrir"][data-id="{item_id}"]'); await pg.wait_for_timeout(100)
            await act('set', k='nota', v='5'); await fill('agr', 'Serviu certinho, obrigado!'); await act('avaliar', id=item_id); await pg.wait_for_timeout(150)
            check('Avaliação de Cris' in await texto(), 'avaliação salva')

            # 6. Item de exemplo: reservar, testar código, recomeçar
            await act('voltar'); await act('tab', v='vitrine'); await pg.click('[data-act="abrir"][data-id="exemplo-casaco"]'); await pg.wait_for_timeout(80)
            await act('reservar', id='exemplo-casaco'); await pg.wait_for_selector('.code')
            cod_ex = (await pg.inner_text('.code b')).strip()
            await pg.click('text=Testar: confirmar entrega como doador')
            for d in cod_ex: await act('tecla', v=d)
            await act('confirmar', id='exemplo-casaco'); await pg.wait_for_selector('text=Doação concluída')
            await act('exReset', id='exemplo-casaco'); await pg.wait_for_selector('text=Tenho interesse')
            check(True, 'exemplo: reserva, código e recomeço funcionam')
            await sair()

            # 7. Cancelamento e transporte com uma terceira conta (Bia)
            await fill('email', 'ana@teste.com'); await fill('senha', 'segredo1'); await pg.click('#fauth button[type=submit]'); await pg.wait_for_selector('#vit')
            await act('tab', v='doar'); await fill('d_titulo', 'Mesa de estudo')
            await act('set', k='d_cat', v='Móveis'); await act('set', k='d_est', v='Usado'); await fill('d_ponto', 'Portaria do prédio')
            await act('publicar'); await pg.wait_for_selector('.modal'); await act('fecharModal')
            mesa = await pg.evaluate("Object.keys(__mockdb).filter(k=>k.startsWith('items/')).map(k=>k.split('/')[1]).find(id=>__mockdb['items/'+id].titulo==='Mesa de estudo')")
            await sair()
            await act('google'); await pg.wait_for_selector('#vit')
            await pg.click(f'[data-act="abrir"][data-id="{mesa}"]'); await pg.wait_for_timeout(80)
            await act('reservar', id=mesa); await pg.wait_for_selector('.code')
            await act('set', k='confCancel', v='1'); await act('cancelar', id=mesa); await pg.wait_for_timeout(200)
            st = await pg.evaluate(f"[__mockdb['items/{mesa}'].status, !!__mockdb['codigos/{mesa}'], 'reservadoPor' in __mockdb['items/{mesa}']]")
            check(st == ['disponivel', False, False], 'cancelar devolve o item e apaga o código')
            await act('tab', v='vitrine'); await pg.click(f'[data-act="abrir"][data-id="{mesa}"]'); await pg.wait_for_timeout(80)
            await act('reservar', id=mesa); await pg.wait_for_selector('.code')
            await act('ver', n='transp', id=mesa); await act('transpPedir', id=mesa); await pg.wait_for_timeout(150)
            check('Pedido de transporte aberto' in await texto(), 'pedido de transporte criado')
            await sair()
            await act('set', k='modo', v='criar'); await fill('email', 'bia@teste.com'); await fill('senha', 'segredo2'); await pg.click('#fauth button[type=submit]')
            await pg.wait_for_selector('text=Seu perfil'); await fill('nome', 'Bia'); await fill('bairro', 'Penha'); await act('cadastrar'); await pg.wait_for_selector('#vit')
            await act('tab', v='sacola'); await act('set', k='sac', v='transporte'); await act('transpAceitar', id=mesa); await pg.wait_for_timeout(150)
            await act('ver', n='reserva', id=mesa); await pg.wait_for_timeout(150)
            check('Combinem aqui' in await texto() or 'Conversa' in await texto(), 'voluntária abre a conversa')
            check('Não foi possível abrir a conversa' not in await texto(), 'voluntária tem acesso à conversa')
            await act('voltar'); await act('set', k='sac', v='transporte'); await act('transpDesistir', id=mesa); await pg.wait_for_timeout(150)
            check(await pg.evaluate(f"__mockdb['transportes/{mesa}'].status") == 'aberto', 'voluntária desiste e o pedido reabre')
            # Bia tenta reservar algo já reservado e tenta concluir a entrega de outro: o servidor recusa
            r1 = await pg.evaluate(f"firebase.firestore().doc('items/{mesa}').update({{status:'entregue',entregueEm:1,codigoInformado:'0000'}}).then(()=>'ok').catch(e=>e.code)")
            check(r1 == 'permission-denied', 'quem não é doador não conclui a entrega')
            r2 = await pg.evaluate("firebase.firestore().collection('items').doc().set({titulo:'x',categoria:'Outros',estado:'Bom',descricao:'',tamanho:'',ponto:'p',bairro:'',retirada:[],doadorId:'outra',status:'disponivel',criadoEm:1}).then(()=>'ok').catch(e=>e.code)")
            check(r2 == 'permission-denied', 'ninguém publica em nome de outra pessoa')

            # 8. Tema escuro da vitrine e do login
            await pg.emulate_media(color_scheme='dark'); await act('tab', v='vitrine'); await pg.wait_for_timeout(150)
            await pg.screenshot(path=str(OUT / '08-vitrine-escuro.png'), full_page=False)
            await sair(); await pg.screenshot(path=str(OUT / '09-login-escuro.png'), full_page=False)

            largura = await pg.evaluate('document.documentElement.scrollWidth')
            check(largura <= 400, f'sem rolagem lateral (largura {largura})')
            erros_reais = [e for e in erros if 'favicon' not in e and 'fonts.g' not in e and 'ERR_' not in e]
            check(not erros_reais, 'sem erros de JavaScript' + ('' if not erros_reais else ': ' + ' | '.join(erros_reais[:3])))
            print('negadas pelo servidor:', await pg.evaluate('__denials'))
            await b.close()
    finally:
        srv.terminate()
    print(f'\n{len(ok)} ok, {len(falhas)} falhas')
    for f in falhas: print(' -', f)

asyncio.run(main())
