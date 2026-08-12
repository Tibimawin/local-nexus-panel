# Plano: Editor de Modelos de Notificação com Variáveis

Implementar um sistema de gerenciamento de modelos de notificação persistentes com suporte a variáveis dinâmicas (ex: {nome}, {oferta}, {link}) para facilitar a personalização rápida de mensagens.

## Mudanças propostas

### Persistência e Dados
- **Nova Coleção `notification_templates`**: Criar uma nova tabela/coleção no Firestore para armazenar os modelos personalizados pelo administrador.
- **Estrutura do Modelo**: `id`, `name`, `title`, `body`, `type`, `variables` (lista de chaves permitidas).

### Interface de Gerenciamento
- **Editor de Modelos**: Nova aba ou seção na página de Notificações para criar, editar e excluir modelos.
- **Inserção de Variáveis**: Botões rápidos no editor para inserir tags de variáveis no texto.

### Integração com o Disparo
- **Resolução de Variáveis**: Ao aplicar um modelo no formulário de disparo, abrir um pequeno formulário para preencher os valores das variáveis antes de gerar o texto final.
- **Preview em tempo real**: Mostrar como a notificação ficará após a substituição das variáveis.

## Checklist de Implementação
- [ ] Definir tipo `NotificationTemplateDoc` em `src/lib/types.ts`.
- [ ] Criar componente `TemplateEditor` em `src/routes/notificacoes.tsx`.
- [ ] Implementar diálogo de preenchimento de variáveis ao selecionar um modelo.
- [ ] Adicionar lógica de `replace` para converter `{variavel}` em valores reais.
- [ ] Atualizar as Firestore Rules (mentalmente, para o usuário aplicar) para permitir acesso à nova coleção.
