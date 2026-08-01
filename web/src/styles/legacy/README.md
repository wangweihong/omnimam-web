# Legacy CSS

Both CSS files in this directory are marked `@deprecated` and remain enabled only for historical compatibility:

- `components.css`: unmigrated global component, page, and domain selectors.
- `ai-chat.css`: unmigrated AI Chat selectors.

They are not visual facts and must not receive new business styles. Migrate and remove their rules one visual unit at a time only after all owning references have moved to the Demo-derived Token and CSS ownership model.
