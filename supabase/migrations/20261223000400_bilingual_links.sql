alter table public.allinone_links
  add column description_en text not null default '' check (length(description_en) <= 320),
  drop constraint allinone_links_description_check,
  add constraint allinone_links_description_check check(length(description) <= 320);
grant insert(description_en), update(description_en) on public.allinone_links to authenticated;

update public.allinone_links as l set description_en = d.en
from (values
  ('Construye un intérprete, un buscador o una base de datos desde cero con guías paso a paso.','Build an interpreter, a search engine or a database from scratch with step-by-step guides.'),
  ('Elige un proyecto según tu nivel y practica con historias de usuario y funciones extra.','Pick a project for your skill level and practice with user stories and bonus features.'),
  ('Rutas de aprendizaje y guías para decidir qué estudiar según tu especialidad.','Learning paths and guides to help you decide what to study for your specialty.'),
  ('Explora APIs gratuitas por categoría y consulta sus requisitos de autenticación.','Browse free APIs by category and check their authentication requirements.'),
  ('Encuentra servicios con planes gratuitos para alojar, probar y monitorizar tus proyectos.','Find free plans for hosting, testing and monitoring your projects.'),
  ('Repasa 33 conceptos de JavaScript, desde el ámbito de las variables hasta la asincronía.','Review 33 JavaScript concepts, from variable scope to asynchronous code.')
) as d(es,en)
where l.description = d.es and l.description_en = '';
