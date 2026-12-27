# FinFamWeb

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.5.

## Acceso a los módulos

La pantalla inicial (`/`) permite acceder a Administración (`/admin`) o Usuario (`/usuario`). Las páginas de destino son componentes iniciales; sus funcionalidades se implementarán en historias posteriores.

Al seleccionar un integrante, el módulo Usuario consulta su contexto y lo guarda durante 24 horas en la cookie `sesion`. Si el contexto supera el límite de tamaño del navegador, se muestra un error. Como contiene datos personales y financieros, es accesible desde JavaScript y se envía al servidor, utilice HTTPS y no la considere una credencial de autenticación.

Los formularios de ingresos y gastos muestran los medios financieros de esa sesión. Cuando un medio tiene fecha de cierre, el período financiero pasa al mes siguiente si la fecha de la operación es posterior al cierre.
Para gastos familiares, los integrantes y sus porcentajes de participación iniciales también se obtienen de la sesión.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
