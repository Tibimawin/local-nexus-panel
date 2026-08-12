# Plano de Melhoria do Módulo de Notificações

Adicionar funcionalidades de edição, exclusão, reenvio e modelos de notificações pré-definidos para agilizar a comunicação com os usuários.

## Mudanças propostas

### Funcionalidades Administrativas
- **Edição e Exclusão**: Adicionar botões de ação no histórico de notificações para editar ou remover registros.
- **Reenvio**: Permitir carregar os dados de uma notificação enviada anteriormente de volta para o formulário de disparo.
- **Modelos (Templates)**: Criar uma lista de modelos comuns (Promoção, Manutenção, Verificação, Boas-vindas) para preenchimento rápido.

### Detalhes Técnicos
- Atualizar `src/routes/notificacoes.tsx` para incluir estados de edição.
- Implementar hooks `useUpdate` e `useDelete` de `src/hooks/use-firestore.ts`.
- Adicionar componentes `DropdownMenu` ou botões de ação direta no histórico.
- Interface de seleção de modelos com botões de atalho acima do formulário.

## Checklist de Implementação
- [ ] Criar constante `NOTIFICATION_TEMPLATES`.
- [ ] Adicionar suporte a edição no componente `NotificationsPage`.
- [ ] Implementar diálogos de confirmação para exclusão.
- [ ] Adicionar botões de "Reenviar" e "Editar" em cada card do histórico.
- [ ] Adicionar seção de modelos rápidos no topo do formulário.
