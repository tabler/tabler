<script lang="ts">
  import { IconAlertTriangle, IconDotsVertical, IconEdit, IconInfoCircle, IconPlus, IconTrash } from '@tabler/icons-svelte'
  import { Alert, Avatar, Badge, Button, Card, CardActions, CardBody, CardHeader, Dropdown, DropdownDivider, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, ModalFooter, ModalHeader, Spinner, themeOptions, tooltip, useApp, type ColorMode, type ThemeColor, type ThemeConfig } from '@tabler/svelte'

  interface User {
    id: number
    name: string
    email: string
    initials: string
    color: ThemeColor
    status: 'Active' | 'Invited'
  }

  const initialUsers: User[] = [
    { id: 1, name: 'Olivia Hart', email: 'olivia@example.com', initials: 'OH', color: 'blue', status: 'Active' },
    { id: 2, name: 'Marcus Webb', email: 'marcus@example.com', initials: 'MW', color: 'green', status: 'Active' },
    { id: 3, name: 'Priya Nair', email: 'priya@example.com', initials: 'PN', color: 'orange', status: 'Invited' },
  ]

  let { onThemeChange }: { onThemeChange: (theme: ThemeConfig) => void } = $props()

  const app = useApp()
  const modes: ColorMode[] = ['light', 'dark', 'auto']

  let users = $state.raw(initialUsers)
  let selected = $state.raw<User>()
  let confirming = $state(false)
  let saving = $state(false)

  function save() {
    saving = true
    setTimeout(() => (saving = false), 1500)
  }

  function askToRemove(user: User) {
    selected = user
    confirming = true
  }

  function remove() {
    users = users.filter((user) => user.id !== selected?.id)
    confirming = false
  }
</script>

<div class="page">
  <main class="page-wrapper">
    <div class="page-header">
      <div class="container-xl"><h1 class="page-title">Tabler Svelte</h1></div>
    </div>
    <div class="page-body">
      <div class="container-xl">
        <Alert color="info" title="This is a prototype" icon={IconInfoCircle} dismissible>The styles and the behavior come from @tabler/core.</Alert>

        <div class="row row-cards">
          <div class="col-lg-8">
            <Card>
              <CardHeader title="Users">
                <CardActions>
                  <Button color="primary" icon={IconPlus} disabled={users.length === initialUsers.length} onclick={() => (users = initialUsers)}>Restore users</Button>
                </CardActions>
              </CardHeader>
              <div class="list-group list-group-flush">
                {#each users as user (user.id)}
                  <div class="list-group-item">
                    <div class="row align-items-center">
                      <div class="col-auto">
                        <Avatar color={user.color}>{user.initials}</Avatar>
                      </div>
                      <div class="col text-truncate">
                        <div>{user.name}</div>
                        <div class="text-secondary text-truncate">{user.email}</div>
                      </div>
                      <div class="col-auto">
                        <Badge color={user.status === 'Active' ? 'green' : 'yellow'} light>{user.status}</Badge>
                      </div>
                      <div class="col-auto">
                        <Dropdown>
                          <DropdownToggle action caret={false} icon={IconDotsVertical} aria-label={`Actions for ${user.name}`} />
                          <DropdownMenu align="end">
                            <DropdownItem icon={IconEdit}>Edit</DropdownItem>
                            <DropdownDivider />
                            <DropdownItem icon={IconTrash} color="danger" onclick={() => askToRemove(user)}>Delete</DropdownItem>
                          </DropdownMenu>
                        </Dropdown>
                      </div>
                    </div>
                  </div>
                {/each}
              </div>
            </Card>
          </div>

          <div class="col-lg-4">
            <Card class="mb-3">
              <CardHeader title="Theme" />
              <CardBody>
                <div class="btn-list">
                  {#each modes as value (value)}
                    <Button size="sm" color={value === app.mode ? 'primary' : undefined} aria-pressed={value === app.mode} onclick={() => app.setMode(value)}>{value}</Button>
                  {/each}
                </div>
                <label class="form-label mt-3" for="primary">Primary color</label>
                <select id="primary" class="form-select" bind:value={() => app.config.theme?.primary, (primary) => onThemeChange({ primary })}>
                  {#each themeOptions.primary as value (value)}<option {value}>{value}</option>{/each}
                </select>
                <label class="form-label mt-3" for="radius">Radius</label>
                <select id="radius" class="form-select" bind:value={() => app.config.theme?.radius, (radius) => onThemeChange({ radius })}>
                  {#each themeOptions.radius as value (value)}<option {value}>{value}</option>{/each}
                </select>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Buttons" />
              <CardBody>
                <div class="btn-list">
                  <Button color="primary" loading={saving} onclick={save}>Save</Button>
                  <Button>Cancel</Button>
                  <Button variant="ghost" color="danger">Delete</Button>
                  <Button icon={IconEdit} aria-label="Edit" {@attach tooltip('Edit the profile')} />
                </div>
                <div class="mt-3"><Spinner size="sm" /> <span class="text-secondary ms-2">Loading data</span></div>
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  </main>

  <Modal bind:open={confirming} size="sm" status="danger">
    <ModalHeader title="Delete user" />
    <ModalBody><IconAlertTriangle class="icon text-danger me-2" /> {selected?.name} will lose access.</ModalBody>
    <ModalFooter>
      <Button dismiss>Cancel</Button>
      <Button color="danger" class="ms-auto" onclick={remove}>Delete</Button>
    </ModalFooter>
  </Modal>
</div>
