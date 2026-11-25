# Onboarding architecture

The first-run dialog opens after persistence loads. Users can dismiss it, launch the tour, or choose tutorials. The Help Center can reopen the dialog. The tour stores its position and active state, navigates real application routes, and highlights stable `data-tour` attributes. A missing target leaves the tour card usable.

Tutorial definitions specify a route, business event, and task instruction per step. Repository commands emit events only after successful writes. The lifecycle verifies the project, order, and bill where a step depends on a previous record. Pause and resume state persists across a refresh.

Practice mode isolates business records from the main dataset. Learning activity belongs to the current browser and tutorial progress is invalidated when leaving the dataset it references.
