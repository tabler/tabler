<script setup lang="ts">
import { ref } from 'vue'
import { IconAlertTriangle, IconDotsVertical, IconEdit, IconInfoCircle, IconPlus, IconTrash } from '@tabler/icons-vue'
import { Alert, Avatar, Badge, Button, Card, CardActions, CardBody, CardHeader, Dropdown, DropdownDivider, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, ModalFooter, ModalHeader, Spinner, Tooltip, themeOptions, useApp, type ColorMode, type ThemeColor, type ThemeConfig } from '@tabler/vue'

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

const emit = defineEmits<{ themeChange: [theme: ThemeConfig] }>()
const { config, mode, setMode } = useApp()
const modes: ColorMode[] = ['light', 'dark', 'auto']

const users = ref(initialUsers)
const selected = ref<User>()
const confirming = ref(false)
const saving = ref(false)

function save() {
  saving.value = true
  setTimeout(() => (saving.value = false), 1500)
}

function askToRemove(user: User) {
  selected.value = user
  confirming.value = true
}

function remove() {
  users.value = users.value.filter((user) => user.id !== selected.value?.id)
  confirming.value = false
}
</script>

<template>
  <div class="page">
    <main class="page-wrapper">
      <div class="page-header">
        <div class="container-xl"><h1 class="page-title">Tabler Vue</h1></div>
      </div>
      <div class="page-body">
        <div class="container-xl">
          <Alert color="info" title="This is a prototype" :icon="IconInfoCircle" dismissible>The styles and the behavior come from @tabler/core.</Alert>

          <div class="row row-cards">
            <div class="col-lg-8">
              <Card>
                <CardHeader title="Users">
                  <CardActions>
                    <Button color="primary" :icon="IconPlus" :disabled="users.length === initialUsers.length" @click="users = initialUsers">Restore users</Button>
                  </CardActions>
                </CardHeader>
                <div class="list-group list-group-flush">
                  <div v-for="user in users" :key="user.id" class="list-group-item">
                    <div class="row align-items-center">
                      <div class="col-auto">
                        <Avatar :color="user.color">{{ user.initials }}</Avatar>
                      </div>
                      <div class="col text-truncate">
                        <div>{{ user.name }}</div>
                        <div class="text-secondary text-truncate">{{ user.email }}</div>
                      </div>
                      <div class="col-auto">
                        <Badge :color="user.status === 'Active' ? 'green' : 'yellow'" light>{{ user.status }}</Badge>
                      </div>
                      <div class="col-auto">
                        <Dropdown>
                          <DropdownToggle action :caret="false" :icon="IconDotsVertical" :aria-label="`Actions for ${user.name}`" />
                          <DropdownMenu align="end">
                            <DropdownItem :icon="IconEdit">Edit</DropdownItem>
                            <DropdownDivider />
                            <DropdownItem :icon="IconTrash" color="danger" @click="askToRemove(user)">Delete</DropdownItem>
                          </DropdownMenu>
                        </Dropdown>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            <div class="col-lg-4">
              <Card class="mb-3">
                <CardHeader title="Theme" />
                <CardBody>
                  <div class="btn-list">
                    <Button v-for="value in modes" :key="value" size="sm" :color="value === mode ? 'primary' : undefined" :aria-pressed="value === mode" @click="setMode(value)">{{ value }}</Button>
                  </div>
                  <label class="form-label mt-3" for="primary">Primary color</label>
                  <select id="primary" class="form-select" :value="config.theme?.primary" @change="emit('themeChange', { primary: themeOptions.primary[($event.target as HTMLSelectElement).selectedIndex] })">
                    <option v-for="value in themeOptions.primary" :key="value" :value="value">{{ value }}</option>
                  </select>
                  <label class="form-label mt-3" for="radius">Radius</label>
                  <select id="radius" class="form-select" :value="config.theme?.radius" @change="emit('themeChange', { radius: themeOptions.radius[($event.target as HTMLSelectElement).selectedIndex] })">
                    <option v-for="value in themeOptions.radius" :key="value" :value="value">{{ value }}</option>
                  </select>
                </CardBody>
              </Card>
              <Card>
                <CardHeader title="Buttons" />
                <CardBody>
                  <div class="btn-list">
                    <Button color="primary" :loading="saving" @click="save">Save</Button>
                    <Button>Cancel</Button>
                    <Button variant="ghost" color="danger">Delete</Button>
                    <Tooltip content="Edit the profile">
                      <Button :icon="IconEdit" aria-label="Edit" />
                    </Tooltip>
                  </div>
                  <div class="mt-3"><Spinner size="sm" /> <span class="text-secondary ms-2">Loading data</span></div>
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </main>

    <Modal v-model:open="confirming" size="sm" status="danger">
      <ModalHeader title="Delete user" />
      <ModalBody><IconAlertTriangle class="icon text-danger me-2" /> {{ selected?.name }} will lose access.</ModalBody>
      <ModalFooter>
        <Button dismiss>Cancel</Button>
        <Button color="danger" class="ms-auto" @click="remove">Delete</Button>
      </ModalFooter>
    </Modal>
  </div>
</template>
