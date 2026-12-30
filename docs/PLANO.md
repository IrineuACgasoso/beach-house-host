# Casa 210 — Plano de refatoração e evolução

> Objetivo: transformar o site em um **app de aluguel de temporada de verdade** — o hóspede precisa
> entender *quanto custa*, *se cabe*, *onde dorme*, *quais são as regras* e *como reservar com confiança*,
> e o anfitrião precisa receber pedidos limpos, sem risco de spam ou vazamento de dados.

Legenda: ✅ feito · 🔄 em andamento · ⬜ a fazer · 🙋 depende de informação sua

---

## Diagnóstico (dezembro/2026)

### O que falta para "ter cara de app de aluguel"
| Lacuna | Por que importa |
|---|---|
| **Sem preço** (diária, temporada, limpeza, total) | É a primeira pergunta de qualquer hóspede. Sem isso, o calendário é só um formulário de contato. |
| **Sem número de hóspedes** | Não há como validar capacidade nem calcular preço por pessoa. |
| **Sem mínimo de noites / horários de check-in e check-out** | Pedidos chegam fora das regras e geram retrabalho no WhatsApp. |
| **Sem "Onde você vai dormir"** (camas por quarto) | Famílias decidem pela distribuição de camas. |
| **Sem mapa / localização visual** | "100 m da praia" precisa ser visto. |
| **Sem avaliações, anfitrião e FAQ** | Prova social e confiança — o que fecha a reserva. |
| **Sem barra de reserva fixa no celular** | Padrão de todo app de aluguel; hoje o CTA some ao rolar. |
| **Sem política de cancelamento / sinal** | Expectativa clara antes do pedido. |

### Problemas técnicos encontrados
| Severidade | Problema |
|---|---|
| 🔴 Privacidade | O navegador lê o Google Agenda direto com `VITE_GOOGLE_API_KEY`. Para isso a agenda precisa estar pública — e os eventos contêm **nome, telefone e e-mail dos hóspedes** (`description` do evento). Dependendo do compartilhamento, qualquer pessoa consegue ler esses dados. |
| 🔴 Segurança | `/api/reservar` aceita qualquer POST sem validação: qualquer um pode **bloquear o calendário inteiro** com pedidos falsos, datas passadas ou invertidas, ou por cima de reservas existentes. |
| 🔴 Segurança | O e-mail interpola `nome`/`observacoes` sem escapar HTML (injeção de HTML no e-mail do anfitrião). |
| 🟠 Bug | Se o e-mail falha **depois** do evento ser criado, a API responde erro → o hóspede tenta de novo → pedido duplicado. |
| 🟠 Bug | Datas enviadas como `Date` → `toISOString()` no servidor: em fusos à frente de UTC a reserva cai **um dia antes**. |
| 🟠 Bug | Não é possível fazer check-out no dia em que outra reserva faz check-in (deveria poder — é o "dia de virada"). |
| 🟠 UX | Se a agenda falha ao carregar, o calendário mostra **tudo livre** silenciosamente. |
| 🟡 Performance | 17 MB de imagens (PNGs de até 2 MB) sem versões responsivas/WebP. |
| 🟡 SEO | Sem Open Graph (preview feio no WhatsApp), sem Schema.org, sem sitemap. |
| 🟡 Código | `tailwind.config.js` e `postcss.config.js` não são usados (Tailwind v4 via plugin do Vite); sem testes; sem CI; sem `.env.example`; regras de data duplicadas entre front e back. |

---

## Etapas

### ✅ Etapa 0 — Redesign visual
Hero, navbar, galeria em mosaico + lightbox, seções, calendário e rodapé modernizados na paleta da casa.

### ✅ Etapa 1 — Fundação da reserva (segurança, privacidade e confiabilidade)
O núcleo do produto é o pedido de reserva; tudo o que vem depois depende dele ser confiável.
- [x] `GET /api/disponibilidade`: o servidor lê a agenda com a service account e devolve **só as datas ocupadas** (sem nomes/contatos), com cache na CDN. Remove a chave de API do front.
- [x] Lógica de datas compartilhada entre front e back (`shared/`) — uma única fonte da verdade.
- [x] `/api/reservar`: validação completa (campos, formatos, datas futuras, check-out > check-in, limite de noites), **checagem de conflito** com a agenda antes de inserir (409), honeypot anti-bot, escape de HTML no e-mail.
- [x] Falha no e-mail não derruba o pedido (evento já criado = sucesso).
- [x] Datas trafegam como `AAAA-MM-DD` (fim do bug de fuso).
- [x] Evento criado como **solicitação pendente** (⏳, amarelo) para o anfitrião distinguir de reservas confirmadas.
- [x] Check-out permitido no dia de check-in de outra reserva.
- [x] Calendário com estado de erro + "tentar novamente"; erros do formulário inline (sem `alert`); conflito recarrega a disponibilidade.
- [x] Testes automáticos (`npm test`) para as regras de data e validação.

**Ação sua após o deploy:** ver "Checklist de deploy da Etapa 1" no fim do arquivo.

### ✅ Etapa 2 — Configuração da casa + widget de reserva de verdade 🙋
- [x] `shared/casa.js` (em `shared/` para o site e a API usarem a mesma fonte): capacidade, horários, mínimo de noites, temporadas (datas fixas, anuais ou Carnaval calculado automaticamente), taxa de limpeza, hóspedes extras.
- [x] Widget estilo app: preço "a partir de / noite", seletor de hóspedes (adultos/crianças/bebês), resumo de valores por temporada, aviso de mínimo de noites.
- [x] Preço por noite nos próprios dias do calendário; check-outs abaixo do mínimo ficam bloqueados.
- [x] Barra fixa no celular com preço + "Reservar".
- [x] Servidor valida mínimo/capacidade, recalcula o orçamento (409 `PRECO_ALTERADO` se o site estava desatualizado) e grava hóspedes + total no evento e no e-mail.
- [x] WhatsApp pré-preenchido com datas, hóspedes e valor.

**🙋 Ação sua:** os valores em `shared/casa.js` marcados com 🙋 são EXEMPLOS — confirme antes do deploy.

### 🔄 Etapa 3 — Conteúdo que vende 🙋
O código está pronto; falta o conteúdo que só você tem. Tudo se edita em `src/data/conteudo.js`.
- [x] "Onde você vai dormir": cartões por quarto com foto e camas (descritas pelas fotos 🙋 confirmar tamanhos e se a kitnet é a 2ª suíte).
- [x] Comodidades agrupadas + modal "Mostrar todas" (🙋 completar cozinha, roupa de cama, vagas…).
- [x] Bloco "Bom saber": check-in/out, estadia, pagamento e cancelamento (sinal e política definidos).
- [x] Mapa aproximado, carregado só ao chegar na tela, + distâncias já conhecidas (🙋 mercado, Galés, aeroportos).
- [x] FAQ (🙋 berço, roupa de cama, estacionamento).
- [ ] Seção do anfitrião: componente pronto, **oculto** até preencher `ANFITRIAO`.
- [ ] Avaliações reais: componente pronto, **oculto** até preencher `AVALIACOES` — **nunca inventadas**.

### ✅ Etapa 4 — Formulário e pós-reserva
- [x] Máscara e validação de telefone/e-mail ao preencher (aceita números do exterior com `+`); toast.
- [x] Consentimento LGPD (exigido também no servidor) + `public/privacidade.html` (🙋 revisar o texto).
- [x] Anti-robô: Cloudflare Turnstile (liga com as chaves 🙋) + limite de 8 envios por IP a cada 10 min.
- [x] E-mails ao hóspede: pedido recebido, confirmado e recusado (ligam com um domínio no Resend 🙋).
- [x] Tela de sucesso com resumo, próximos passos e "Adicionar à minha agenda" (.ics).
- [x] Link no e-mail do anfitrião para confirmar/recusar, que atualiza ou apaga o evento (liga com `RESERVA_SECRET` 🙋).

**Ação sua:** ver "Checklist de deploy da Etapa 4" no fim do arquivo.

### ✅ Etapa 5 — Performance e SEO
- [x] Fotos em WebP com até 4 tamanhos (`srcset`), lazy-load e miniatura borrada, geradas no build a partir dos originais em `src/assets/galeria`.
- [x] Foto de abertura e fontes pré-carregadas; fontes servidas pelo próprio site (sem Google Fonts).
- [x] Open Graph + Twitter card (`public/og.jpg`), ícones e manifest.
- [x] Schema.org `VacationRental` (sem preço nem avaliações), `sitemap.xml` e `robots.txt`, gerados por `vite/seo.js`.
- [x] Lighthouse no celular, em servidor local: performance 98–99, acessibilidade 100, boas práticas 100, SEO 100.
- [x] Vercel Analytics + evento `pedido_enviado` (liga no painel 🙋).
- [ ] 🙋 Foto de abertura maior: a atual tem só 960×544 e fica suave em telas grandes. Ideal: 1920 px ou mais de largura.

**Ação sua:** ver "Checklist de deploy da Etapa 5" no fim do arquivo.

### ✅ Etapa 6 — Qualidade de código e DX
- [x] Configs e dependências mortas removidas (`tailwind.config.js`, `postcss.config.js`, `autoprefixer`…); `npm audit` sem falhas conhecidas.
- [x] Organização por domínio (`src/features/{reserva,casa,regiao,contato}`, `src/layout`, `src/ui`) e componentes base: Botao, Cartao, Campo, Aviso.
- [x] GitHub Actions: lint, testes e build em cada pull request e em cada push na `main`.
- [x] README com screenshots, arquitetura e "onde mudar o quê"; `.env.example` completo.
- [x] Link do mapa do Rei das Coxinhas corrigido.
- [ ] 🙋 `icon.png`, `logo.png` e `watermark.png` em `src/assets` não são usados: apagar ou guardar em outro lugar?

### 🔄 Etapa 7 — Opcionais
- [x] Inglês (`/en/`) e espanhol (`/es/`): site, formulário, e-mails ao hóspede, política de privacidade e páginas próprias para o Google. O anfitrião continua lendo tudo em português e vê o idioma do hóspede no pedido.
- [x] Preços editáveis sem deploy por planilha do Google (opcional). Se o preço mudar com o formulário aberto, o total é atualizado na tela e o hóspede confirma de novo.
- [ ] 🙋 Peça para alguém que fale bem inglês e espanhol ler as traduções, principalmente a política de privacidade.
- [x] Sinal via Pix (Mercado Pago) com confirmação automática. Nada é cobrado no pedido: o anfitrião aceita, define o valor e só então o Pix é gerado (liga com as chaves 🙋).
- [x] Sinal (50% em 24 horas) e cancelamento (devolução integral até 7 dias antes do check-in) definidos e mostrados em "Bom saber".
- [ ] 🙋 Fazer um pagamento de teste do Pix antes de usar.
- [ ] 🙋 Definir diárias, temporadas e taxas: os valores no ar ainda são de TESTE.

---

## 🙋 Informações que preciso de você (para as Etapas 2 e 3)
1. Diária na baixa e na alta temporada; quais períodos são alta (réveillon, carnaval, julho…)?
2. Taxa de limpeza? Cobra por hóspede extra acima de algum número?
3. Mínimo de noites (geral e em feriados).
4. Horários de check-in e check-out.
5. Distribuição de camas por quarto (casal, solteiro, beliche, sofá-cama).
6. Política de cancelamento e de sinal (ex.: 50% na reserva).
7. Avaliações reais que você já tem (Airbnb, Booking, Google, prints de WhatsApp com autorização).
8. Endereço/ponto no mapa que pode ser exibido publicamente (pode ser aproximado).
9. Nome e foto do anfitrião para a seção "Seu anfitrião".

---

## Checklist de deploy da Etapa 1
1. Na Vercel, adicione a variável **`GOOGLE_CALENDAR_ID`** (mesmo valor de `VITE_GOOGLE_CALENDAR_ID`). A API ainda aceita o nome antigo como alternativa, mas o prefixo `VITE_` é para variáveis do navegador.
2. `VITE_GOOGLE_API_KEY` deixa de ser usada — pode remover da Vercel e **revogar a chave** no Google Cloud.
3. No Google Agenda, em *Configurações da agenda → Permissões de acesso*, **desmarque "Disponibilizar publicamente"**. A service account continua com acesso (ela já precisa dele para criar eventos).
4. Novos pedidos chegam como **"⏳ Solicitação: Nome"** em amarelo. Ao confirmar, renomeie/mude a cor; ao recusar, apague o evento para liberar as datas.

---

## Checklist de deploy da Etapa 4
Sem estas variáveis o site funciona como antes; cada uma liga um recurso (detalhes em `.env.example`).
1. **`RESERVA_SECRET`**: liga o link confirmar/recusar. Quem tiver o link pode decidir sobre o pedido, então não encaminhe o e-mail. Trocar o segredo invalida os links antigos.
2. **`VITE_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`**: crie um widget em Cloudflare → Turnstile com o domínio do site. Defina as duas juntas e faça um novo deploy: só com a secreta, todo pedido é recusado.
3. **`RESEND_FROM_EMAIL`** (e `RESEND_REPLY_TO`): depois de verificar um domínio no Resend.
4. **Limite por IP de verdade:** o do código conta por instância da função. Na Vercel, em *Firewall*, crie uma regra de *rate limit* para `/api/reservar`.
5. Leia `public/privacidade.html` e confirme o texto (quem é o responsável pelos dados e por quanto tempo ficam guardados).

---

## Planilha de preços (Etapa 7, opcional)
1. No Google Cloud, no mesmo projeto da service account, ative a **Google Sheets API**.
2. Crie uma planilha com duas abas, chamadas exatamente **Preços** e **Temporadas**. Os modelos estão em `docs/planilha/` (*Arquivo → Importar → Inserir novas páginas*); confira os nomes das abas depois de importar.
3. Compartilhe a planilha com o e-mail da service account (`CLOUD_RESERVE_MANAGER_MAIL`) como **Leitor**. Não precisa deixá-la pública.
4. Na Vercel, defina **`GOOGLE_SHEETS_ID`** (o código do endereço, entre `/d/` e `/edit`) e faça um novo deploy.

Como preencher **Temporadas**:
- A primeira linha que contém a noite vale: deixe as mais específicas em cima.
- `De` e `Até` são a primeira e a última **noite**. `27/12` repete todo ano; `27/12/2026` vale só naquele ano.
- Carnaval com as datas vazias é calculado sozinho a cada ano.
- Mínimo de noites vazio usa o mínimo geral da aba Preços.

A mudança aparece no site em alguns minutos. Se houver um valor inválido, o site usa a última leitura boa; sem nenhuma, a agenda mostra "Não foi possível carregar" em vez de um preço errado. O motivo, com a célula, fica nos *Logs* da Vercel.

---

## Painel da casa (/admin/)
Tela privada com os próximos pedidos e reservas, onde quem administra a casa fecha e libera datas.
1. Na Vercel, defina **`ADMIN_SENHA`** (12 caracteres ou mais; use uma senha gerada) e confira se `RESERVA_SECRET` existe. Faça um novo deploy.
2. Abra `https://SEU-DOMINIO/admin/` e entre com a senha. O acesso dura 30 dias por aparelho.
3. Se um celular for perdido, troque `ADMIN_SENHA` e faça um novo deploy: todos os aparelhos são desconectados.

Como funciona:
- Datas bloqueadas viram um evento 🚫 cinza no Google Agenda. Pedidos novos nelas são recusados na hora; o calendário do site pode levar alguns minutos para mostrar.
- Eventos criados à mão no Google Agenda também aparecem, mas só podem ser mudados por lá. O mesmo vale para cancelar uma reserva já confirmada.
- **Limite de tentativas de senha:** o do código conta por instância. No *Firewall* da Vercel, crie também uma regra de *rate limit* para `/api/admin`.

---

## Sinal pelo WhatsApp (jeito manual, recomendado para começar)
1. Na Vercel, defina **`CHAVE_PIX`** com a sua chave e faça um novo deploy. Telefone como chave leva `+55` na frente.
2. Abra o link do e-mail do pedido e use **Pedir o sinal via Pix no WhatsApp**. A mensagem sai no idioma do hóspede, com 50% do total.
3. Para cartão, crie um link de pagamento no Mercado Pago com o valor do sinal, cole em **Pedir o sinal no cartão** e envie a mensagem. Não precisa de chave na Vercel.
4. Confira o dinheiro no extrato (nunca só pelo comprovante), abra o link do e-mail de novo e confirme a reserva.

O pedido continua ⏳ pendente e com as datas bloqueadas até você confirmar ou recusar; nada expira sozinho. Se o Pix automático abaixo for ligado, ele substitui o botão do Pix manual.

---

## Sinal via Pix automático (Etapa 7, opcional)
Sem as chaves, a página do anfitrião continua só com confirmar e recusar.
1. No [painel de desenvolvedores do Mercado Pago](https://www.mercadopago.com.br/developers/panel/app), crie uma aplicação de pagamentos online com **Checkout Transparente** e **API de Orders**. A conta precisa ter uma chave Pix cadastrada.
2. Em *Webhooks → Configurar notificações*, no modo produção, use a URL `https://SEU-DOMINIO/api/webhook-mercadopago` e marque só o evento **Order (Mercado Pago)**. Copie a assinatura secreta.
3. Na Vercel, defina **`MERCADO_PAGO_ACCESS_TOKEN`** (Access Token de produção) e **`MERCADO_PAGO_WEBHOOK_SECRET`** (a assinatura secreta), confira se `RESERVA_SECRET` existe e faça um novo deploy.
4. Faça um pedido de teste, peça um sinal de R$ 1, pague e veja o evento ficar verde na agenda. Depois devolva o valor pelo Mercado Pago.

Como funciona:
- **Amarelo ⏳** é pedido novo, **azul 💠** é sinal pedido, **verde ✅** é reserva confirmada.
- As datas continuam bloqueadas quando o Pix expira. Abra o mesmo link do e-mail para gerar outro Pix ou recusar.
- Para desistir com um Pix em aberto, use o link em vez de apagar o evento: ele cancela a cobrança. Se um Pix for pago sem pedido em aberto, você recebe um e-mail de alerta.
- Devoluções são feitas por você no Mercado Pago e não mudam a agenda.
- O Mercado Pago cobra uma tarifa por Pix recebido; veja a da sua conta.

---

## Checklist de deploy da Etapa 5
1. Na Vercel, abra o projeto → *Analytics* → *Enable*. Eventos personalizados (`pedido_enviado`) podem exigir plano pago; as visitas funcionam sem ele.
2. Se usar domínio próprio, confira se ele é o domínio de produção na Vercel ou defina `SITE_URL`: canonical, prévia e sitemap usam esse endereço.
3. Mande o link para você mesmo no WhatsApp e veja a prévia. Ela fica em cache: se aparecer a antiga, teste com `/?v=2` no fim.
4. No Google Search Console, cadastre o site e envie `sitemap.xml`.
