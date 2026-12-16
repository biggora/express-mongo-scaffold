import model from '../templates/model.ejs';
import controller from '../templates/controller.ejs';
import routes from '../templates/routes.ejs';

/**
 * EJS templates bundled with this package, inlined at build time.
 *
 * @example
 * renderAll(defaultTemplates, config);
 */
export const defaultTemplates: { model: string; controller: string; routes: string } = {
  model,
  controller,
  routes,
};
