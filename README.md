# Mentor Hub Pro

Crie uma aplicação web responsiva de área de membros para uma mentoria, com foco em simplicidade, organização e experiência premium.

OBJETIVO DO SISTEMA

A plataforma deve substituir o acesso direto às pastas do Google Drive, organizando aulas, vídeos complementares, apresentações e materiais de apoio em uma interface profissional, moderna e fácil de usar.

Os arquivos não serão enviados para a plataforma. Todos os vídeos, PDFs, PPTs, DOCs, imagens e materiais complementares serão hospedados no Google Drive. O administrador apenas colará o link compartilhável do Drive no cadastro do conteúdo.

A aplicação deve possuir somente as funcionalidades descritas abaixo. Não adicionar recursos extras nesta primeira versão.

TECNOLOGIA E ESTRUTURA

Utilizar:

React

TypeScript

Supabase para autenticação e banco de dados

Interface totalmente responsiva

Componentes reutilizáveis

Estrutura simples e econômica

Código organizado e preparado para manutenção

Não implementar upload de arquivos

Não implementar pagamentos

Não implementar comentários

Não implementar certificados

Não implementar gamificação

Não implementar notificações

Não implementar recuperação complexa de progresso

TIPOS DE USUÁRIO

Existem apenas dois perfis:

Administrador

Membro

ADMINISTRADOR

O administrador pode:

acessar o painel administrativo;

cadastrar membros;

editar membros;

bloquear membros;

desbloquear membros;

excluir membros;

visualizar a lista de membros;

cadastrar módulos;

editar módulos;

excluir módulos;

definir a ordem dos módulos;

cadastrar conteúdos;

editar conteúdos;

excluir conteúdos;

publicar ou ocultar conteúdos;

definir a ordem dos conteúdos;

liberar ou restringir módulos para membros específicos;

visualizar uma prévia do conteúdo antes de publicar.

MEMBRO

O membro pode:

fazer login;

visualizar apenas os módulos liberados para sua conta;

assistir aos vídeos;

abrir materiais em modo de visualização;

baixar os materiais permitidos;

navegar entre módulos e conteúdos;

acessar a plataforma pelo computador, tablet ou celular;

sair da conta.

AUTENTICAÇÃO

Criar autenticação com Supabase.

Tela de login com:

e-mail;

senha;

botão Entrar;

opção Esqueci minha senha;

mensagem clara em caso de erro;

botão para mostrar ou ocultar a senha.

Não permitir cadastro público.

Somente o administrador poderá cadastrar membros.

Ao cadastrar um membro, permitir informar:

nome completo;

e-mail;

senha provisória;

status ativo ou bloqueado.

Usuários bloqueados não podem acessar a plataforma.

BANCO DE DADOS

Criar as tabelas necessárias no Supabase.

Tabela profiles:

id

full_name

email

role

status

created_at

updated_at

Valores possíveis para role:

admin

member

Valores possíveis para status:

active

blocked

Tabela modules:

id

title

description

cover_image_url

position

status

created_at

updated_at

Valores possíveis para status:

published

hidden

Tabela contents:

id

module_id

title

description

content_type

drive_url

drive_file_id

preview_url

download_url

thumbnail_url

allow_download

position

status

duration_text

created_at

updated_at

Valores possíveis para content_type:

lesson

support_video

pdf

presentation

document

image

complementary_material

Valores possíveis para status:

published

hidden

Tabela member_module_access:

id

member_id

module_id

granted

created_at

Implementar regras de segurança no Supabase para que:

membros visualizem apenas os próprios dados;

membros visualizem apenas módulos liberados;

membros visualizem apenas conteúdos publicados;

membros não acessem o painel administrativo;

apenas administradores possam criar, editar e excluir dados;

usuários bloqueados não consigam acessar conteúdos.

PROCESSAMENTO DOS LINKS DO GOOGLE DRIVE

O administrador deve colar apenas o link comum compartilhável do Google Drive.

Exemplo de link:

https://drive.google.com/file/d/FILE_ID/view?usp=sharing

O sistema deve:

identificar se o link é válido;

extrair automaticamente o FILE_ID;

gerar automaticamente o link de visualização;

gerar automaticamente o link de download;

salvar esses links no banco;

mostrar uma prévia antes de concluir o cadastro.

Gerar o link de visualização neste formato:

https://drive.google.com/file/d/FILE_ID/preview

Gerar o link de download neste formato:

https://drive.google.com/uc?export=download&id=FILE_ID

Também aceitar links com estes formatos:

https://drive.google.com/open?id=FILE_ID

https://drive.google.com/uc?id=FILE_ID

https://docs.google.com/document/d/FILE_ID/edit

https://docs.google.com/presentation/d/FILE_ID/edit

https://docs.google.com/spreadsheets/d/FILE_ID/edit

Criar uma função utilitária única para extrair o ID do arquivo, evitando repetição de código.

Caso o link seja inválido, exibir:

“Não foi possível identificar este arquivo do Google Drive. Verifique o link e tente novamente.”

PAINEL ADMINISTRATIVO

Criar um painel simples com menu lateral.

Itens do menu:

Visão geral

Módulos

Conteúdos

Membros

Acessos

Sair

VISÃO GERAL

Mostrar cards com:

total de membros;

membros ativos;

membros bloqueados;

módulos publicados;

conteúdos publicados.

Não criar gráficos complexos.

MÓDULOS

Tela com:

listagem dos módulos;

busca por título;

botão Novo módulo;

status;

quantidade de conteúdos;

editar;

ocultar ou publicar;

excluir;

alterar ordem.

Formulário de módulo:

título;

descrição;

imagem de capa por URL;

posição;

status.

CONTEÚDOS

Tela com:

busca;

filtro por módulo;

filtro por tipo;

filtro por status;

botão Novo conteúdo;

listagem dos conteúdos;

editar;

ocultar ou publicar;

excluir;

alterar ordem.

Formulário de conteúdo:

módulo;

título;

descrição;

tipo de conteúdo;

link do Google Drive;

URL opcional da imagem de capa;

duração em texto;

permitir download;

posição;

status.

Ao colar o link, exibir automaticamente:

ID do arquivo;

link de visualização;

link de download;

prévia do conteúdo.

MEMBROS

Tela com:

busca por nome ou e-mail;

filtro por status;

botão Novo membro;

nome;

e-mail;

status;

data de cadastro;

editar;

bloquear ou desbloquear;

excluir;

gerenciar acessos.

ACESSOS

Criar uma tela simples para controlar quais módulos cada membro pode acessar.

O administrador deve:

selecionar um membro;

visualizar todos os módulos;

marcar ou desmarcar os módulos liberados;

salvar as alterações.

ÁREA DO MEMBRO

Criar uma interface inspirada em plataformas modernas de streaming e cursos online, porém sem copiar nenhuma marca existente.

ESTRUTURA

Cabeçalho com:

logotipo textual;

botão Início;

botão Meus conteúdos;

nome do usuário;

botão Sair.

Página inicial com:

mensagem de boas-vindas;

módulo em destaque;

seção Continue assistindo, apenas como atalho visual, sem rastreamento avançado;

lista de módulos liberados;

cards de conteúdos recentes.

Os módulos devem ser apresentados em cards horizontais ou em grade.

Cada card deve mostrar:

imagem de capa;

título;

descrição curta;

quantidade de conteúdos;

botão Acessar módulo.

PÁGINA DO MÓDULO

Mostrar:

capa;

título;

descrição;

lista ordenada dos conteúdos.

Cada conteúdo deve mostrar:

ícone de acordo com o tipo;

título;

tipo;

duração, quando informada;

botão Abrir;

botão Baixar, somente quando permitido.

PÁGINA DO CONTEÚDO

Para vídeos:

utilizar iframe responsivo;

usar o link preview do Google Drive;

permitir tela cheia;

permitir autoplay somente após interação do usuário;

mostrar título;

descrição;

módulo;

navegação para conteúdo anterior e próximo;

lista lateral ou inferior com os demais conteúdos do módulo.

Para PDFs, apresentações, documentos e imagens:

mostrar o conteúdo no iframe quando possível;

disponibilizar botão Abrir no Google Drive;

disponibilizar botão Baixar quando permitido;

exibir mensagem alternativa caso a visualização não carregue.

Mensagem alternativa:

“Este conteúdo não pôde ser exibido diretamente. Você pode abrir ou baixar o arquivo.”

DESIGN UI/UX

Criar uma identidade visual moderna, elegante e premium.

Paleta principal:

fundo principal: #090D18

fundo secundário: #111827

cards: #151C2C

card em destaque: #1B2538

cor primária: #6D5DFB

cor primária clara: #8B7CFF

cor de destaque: #21D4A7

texto principal: #F8FAFC

texto secundário: #94A3B8

bordas: rgba(255,255,255,0.08)

erro: #F87171

aviso: #FBBF24

sucesso: #34D399

ESTILO VISUAL

aparência premium;

modo escuro;

visual limpo;

boa hierarquia;

bastante respiro;

bordas discretas;

cantos arredondados entre 12px e 18px;

sombras suaves;

gradientes discretos;

sem excesso de efeitos;

sem excesso de cores;

sem aparência infantil;

sem ícones exagerados;

sem fundos carregados;

sem animações pesadas.

TIPOGRAFIA

Utilizar uma fonte moderna e legível, preferencialmente Inter ou Manrope.

Títulos:

fortes;

elegantes;

com bom espaçamento;

sem exagero de tamanho.

Textos:

leitura confortável;

contraste adequado;

tamanho mínimo de 14px.

BOTÕES

Botão principal:

fundo roxo;

texto branco;

hover com leve brilho;

bordas arredondadas;

altura confortável.

Botão secundário:

fundo transparente;

borda discreta;

texto claro.

Botões destrutivos:

vermelho discreto;

solicitar confirmação antes de excluir.

CARDS

Os cards devem:

possuir imagem de capa em formato 16:9;

manter proporção consistente;

ter hover suave;

apresentar título e descrição;

evitar excesso de informações;

ter estado de carregamento com skeleton.

RESPONSIVIDADE

Desktop:

menu lateral no painel administrativo;

grade de 3 ou 4 cards;

player com lista lateral.

Tablet:

grade de 2 cards;

menu recolhível;

player com lista abaixo.

Celular:

grade de 1 card;

navegação compacta;

player em largura total;

botões grandes;

sem rolagem horizontal;

menu administrativo em drawer.

ESTADOS DA INTERFACE

Criar estados para:

carregando;

sem conteúdos;

erro;

acesso bloqueado;

módulo sem permissão;

link inválido;

conteúdo oculto;

sessão expirada.

Mensagens devem ser claras e em português do Brasil.

TELAS NECESSÁRIAS

Criar somente estas telas:

Login

Recuperar senha

Início do membro

Página do módulo

Página do conteúdo

Perfil básico do membro

Visão geral do administrador

Lista de módulos

Cadastro e edição de módulo

Lista de conteúdos

Cadastro e edição de conteúdo

Lista de membros

Cadastro e edição de membro

Controle de acessos

Página de acesso bloqueado

Página 404

EXPERIÊNCIA DO USUÁRIO

manter navegação simples;

evitar múltiplos cliques;

exibir feedback ao salvar;

utilizar confirmação antes de excluir;

manter formulários curtos;

utilizar campos com rótulos claros;

exibir validação em tempo real;

manter a posição dos conteúdos previsível;

permitir retorno fácil ao módulo;

não abrir arquivos automaticamente em novas abas sem ação do usuário.

DADOS DE DEMONSTRAÇÃO

Criar dados de demonstração para visualizar o sistema.

Criar:

1 administrador;

2 membros;

3 módulos;

4 conteúdos por módulo;

exemplos de aula, vídeo complementar, PDF e apresentação.

Utilizar links de exemplo facilmente substituíveis.

Não incluir dados reais.

REGRAS IMPORTANTES

Toda a interface deve estar em português do Brasil.

Não permitir cadastro público.

Não permitir que um membro veja dados de outro membro.

Não permitir que um membro acesse módulos não liberados.

Não implementar upload de arquivos.

Não armazenar vídeos na aplicação.

Não usar serviços pagos.

Não criar integrações desnecessárias.

Não criar funcionalidades além do escopo.

Não alterar a estrutura após gerar as telas.

Priorizar uma aplicação funcional antes de adicionar detalhes decorativos.

Utilizar componentes reutilizáveis.

Evitar código duplicado.

Criar o banco, autenticação, rotas protegidas e regras de acesso.

Entregar a aplicação navegável e funcional, não apenas um protótipo visual.

NOME TEMPORÁRIO DA PLATAFORMA

Utilizar o nome:

Mentoria Play

Criar um logotipo apenas tipográfico com o texto “Mentoria Play”, sem gerar imagem ou símbolo complexo.

RESULTADO ESPERADO

Uma área de membros funcional, profissional e responsiva, com estética premium semelhante a uma plataforma moderna de conteúdos, onde o administrador cadastra links do Google Drive e libera módulos para membros específicos.

Antes de encerrar, validar:

login;

bloqueio de membro;

acesso por perfil;

cadastro de módulos;

cadastro de conteúdos;

extração do ID do Google Drive;

reprodução no iframe;

botão de download;

controle de acesso por módulo;

responsividade;

rotas protegidas.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://sociedadedopoder.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0300dde7-ceed-42a0-8515-e95dee865d09).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
