import { useState } from 'react'
import { IconAlertTriangle, IconDotsVertical, IconEdit, IconInfoCircle, IconPlus, IconTrash } from '@tabler/icons-react'
import { Alert, Avatar, Badge, Button, Card, CardActions, CardBody, CardHeader, Dropdown, DropdownDivider, DropdownItem, DropdownMenu, DropdownToggle, Modal, ModalBody, ModalFooter, ModalHeader, Spinner, Tooltip, themeOptions, useApp, type ColorMode, type ThemeColor, type ThemeConfig } from '@tabler/react'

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

const modes: ColorMode[] = ['light', 'dark', 'auto']

export function Page({ onThemeChange }: { onThemeChange: (theme: ThemeConfig) => void }) {
  const { config, mode, setMode } = useApp()
  const [users, setUsers] = useState(initialUsers)
  const [selected, setSelected] = useState<User>()
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)

  const save = () => {
    setSaving(true)
    setTimeout(() => setSaving(false), 1500)
  }

  return (
    <div className="page">
      <main className="page-wrapper">
        <div className="page-header">
          <div className="container-xl">
            <h1 className="page-title">Tabler React</h1>
          </div>
        </div>
        <div className="page-body">
          <div className="container-xl">
            <Alert color="info" title="This is a prototype" icon={<IconInfoCircle />} dismissible>
              The styles and the behavior come from @tabler/core.
            </Alert>

            <div className="row row-cards">
              <div className="col-lg-8">
                <Card>
                  <CardHeader title="Users">
                    <CardActions>
                      <Button color="primary" icon={<IconPlus />} disabled={users.length === initialUsers.length} onClick={() => setUsers(initialUsers)}>
                        Restore users
                      </Button>
                    </CardActions>
                  </CardHeader>
                  <div className="list-group list-group-flush">
                    {users.map((user) => (
                      <div className="list-group-item" key={user.id}>
                        <div className="row align-items-center">
                          <div className="col-auto">
                            <Avatar color={user.color}>{user.initials}</Avatar>
                          </div>
                          <div className="col text-truncate">
                            <div>{user.name}</div>
                            <div className="text-secondary text-truncate">{user.email}</div>
                          </div>
                          <div className="col-auto">
                            <Badge color={user.status === 'Active' ? 'green' : 'yellow'} light>
                              {user.status}
                            </Badge>
                          </div>
                          <div className="col-auto">
                            <Dropdown>
                              <DropdownToggle action caret={false} icon={<IconDotsVertical />} aria-label={`Actions for ${user.name}`} />
                              <DropdownMenu align="end">
                                <DropdownItem icon={<IconEdit />}>Edit</DropdownItem>
                                <DropdownDivider />
                                <DropdownItem
                                  icon={<IconTrash />}
                                  color="danger"
                                  onClick={() => {
                                    setSelected(user)
                                    setConfirming(true)
                                  }}
                                >
                                  Delete
                                </DropdownItem>
                              </DropdownMenu>
                            </Dropdown>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="col-lg-4">
                <Card className="mb-3">
                  <CardHeader title="Theme" />
                  <CardBody>
                    <div className="btn-list">
                      {modes.map((value) => (
                        <Button key={value} size="sm" color={value === mode ? 'primary' : undefined} aria-pressed={value === mode} onClick={() => setMode(value)}>
                          {value}
                        </Button>
                      ))}
                    </div>
                    <label className="form-label mt-3" htmlFor="primary">
                      Primary color
                    </label>
                    <select id="primary" className="form-select" value={config.theme?.primary} onChange={(event) => onThemeChange({ primary: themeOptions.primary[event.target.selectedIndex] })}>
                      {themeOptions.primary.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                    <label className="form-label mt-3" htmlFor="radius">
                      Radius
                    </label>
                    <select id="radius" className="form-select" value={config.theme?.radius} onChange={(event) => onThemeChange({ radius: themeOptions.radius[event.target.selectedIndex] })}>
                      {themeOptions.radius.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </CardBody>
                </Card>
                <Card>
                  <CardHeader title="Buttons" />
                  <CardBody>
                    <div className="btn-list">
                      <Button color="primary" loading={saving} onClick={save}>
                        Save
                      </Button>
                      <Button>Cancel</Button>
                      <Button variant="ghost" color="danger">
                        Delete
                      </Button>
                      <Tooltip content="Edit the profile">
                        <Button icon={<IconEdit />} aria-label="Edit" />
                      </Tooltip>
                    </div>
                    <div className="mt-3">
                      <Spinner size="sm" /> <span className="text-secondary ms-2">Loading data</span>
                    </div>
                  </CardBody>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Modal open={confirming} onOpenChange={setConfirming} size="sm" status="danger">
        <ModalHeader title="Delete user" />
        <ModalBody>
          <IconAlertTriangle className="icon text-danger me-2" />
          {selected?.name} will lose access.
        </ModalBody>
        <ModalFooter>
          <Button dismiss>Cancel</Button>
          <Button
            color="danger"
            className="ms-auto"
            onClick={() => {
              setUsers((current) => current.filter((user) => user.id !== selected?.id))
              setConfirming(false)
            }}
          >
            Delete
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
