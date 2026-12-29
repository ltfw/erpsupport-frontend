// views/admin/NavigationAdmin.js
import React, { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react'
import axios from 'axios'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { NONE_VALUE, toSelectValue, fromSelectValue } from '@/lib/utils'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const headClass = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'

// The CoreUI modals used backdrop="static" keyboard={false}: no close on outside click or Escape.
const preventClose = (e) => e.preventDefault()

const NavigationAdmin = () => {
  const [activeTab, setActiveTab] = useState('groups')
  const [groups, setGroups] = useState([])
  const [items, setItems] = useState([])
  // const [roles, setRoles] = useState(['ADM', 'FAS','MKT-SANI', 'MKT-SANI (JABAR)', 'MKT-SANI (JATIM)', 'MKT-SANI (JATENG)', 'GUEST'])
  const [roles, setRoles] = useState([])
  const [access, setAccess] = useState([])

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Modal states
  const [groupModal, setGroupModal] = useState(false)
  const [itemModal, setItemModal] = useState(false)
  const [accessModal, setAccessModal] = useState(false)

  const [editGroup, setEditGroup] = useState(null)
  const [editItem, setEditItem] = useState(null)
  const [editAccess, setEditAccess] = useState(null)

  const API = import.meta.env.VITE_BACKEND_URL + 'admin/navigations'

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true)
      const [groupRes, itemRes, accessRes, rolesRes] = await Promise.all([
        axios.get(API + '/groups'),
        axios.get(API + '/items'),
        axios.get(API + '/access'),
        axios.get(API + '/roles'),
      ])
      setGroups(groupRes.data)
      setItems(itemRes.data)
      setAccess(accessRes.data)
      setRoles(rolesRes.data)
    } catch (err) {
      setError('Failed to load data')
      console.error('Error fetching navigation data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Reset modals
  const resetModals = () => {
    setEditGroup(null)
    setEditItem(null)
    setEditAccess(null)
    setError('')
    setSuccess('')
  }

  // --- GROUPS ---
  const saveGroup = async () => {
    try {
      if (editGroup.MenuKey && editGroup.DisplayName) {
        await axios.post(API + '/groups', editGroup)
        setSuccess('Menu group saved!')
        setGroupModal(false)
        fetchData()
      }
    } catch (err) {
      setError('Save failed')
    }
  }

  const deleteGroup = async (MenuKey) => {
    if (window.confirm('Delete this menu group?')) {
      await axios.delete(API + '/groups/' + MenuKey)
      setSuccess('Deleted!')
      fetchData()
    }
  }

  // --- ITEMS ---
  const saveItem = async () => {
    try {
      if (editItem.ItemKey && editItem.DisplayName && editItem.Route) {
        await axios.post(API + '/items', editItem)
        setSuccess('Item saved!')
        setItemModal(false)
        fetchData()
      }
    } catch (err) {
      setError('Save failed')
    }
  }

  const deleteItem = async (ItemKey) => {
    if (window.confirm('Delete this item?')) {
      await axios.delete(API + '/items/' + ItemKey)
      setSuccess('Deleted!')
      fetchData()
    }
  }

  // --- ACCESS ---
  const saveAccess = async () => {
    try {
      if (editAccess.RoleCode && editAccess.MenuKey) {
        await axios.post(API + '/access', editAccess)
        setSuccess('Access rule saved!')
        setAccessModal(false)
        fetchData()
      }
    } catch (err) {
      setError('Save failed')
    }
  }

  const deleteAccess = async (id) => {
    if (window.confirm('Delete this access rule?')) {
      await axios.delete(API + '/access/' + id)
      setSuccess('Deleted!')
      fetchData()
    }
  }

  return (
    <div data-slot="page" className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Navigation Management</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {success && (
            <Alert>
              <CheckCircle2 aria-hidden="true" className="text-success" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value)}>
            <TabsList>
              <TabsTrigger value="groups">Menu Groups</TabsTrigger>
              <TabsTrigger value="items">Menu Items</TabsTrigger>
              <TabsTrigger value="access">Role Access</TabsTrigger>
            </TabsList>

            {/* === TAB 1: Menu Groups === */}
            <TabsContent value="groups" className="mt-4 flex flex-col gap-4">
              <div>
                <Button
                  onClick={() => {
                    setEditGroup({})
                    setGroupModal(true)
                  }}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Add Group
                </Button>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/60">
                    <TableRow>
                      <TableHead className={headClass}>Key</TableHead>
                      <TableHead className={headClass}>Name</TableHead>
                      <TableHead className={headClass}>Sort</TableHead>
                      <TableHead className={headClass}>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {groups.map((g) => (
                      <TableRow key={g.MenuKey}>
                        <TableCell>{g.MenuKey}</TableCell>
                        <TableCell>{g.DisplayName}</TableCell>
                        <TableCell className="tabular-nums">{g.SortOrder}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="icon-sm"
                              variant="outline"
                              aria-label="Edit"
                              onClick={() => {
                                setEditGroup(g)
                                setGroupModal(true)
                              }}
                            >
                              <Pencil aria-hidden="true" />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="destructive"
                              aria-label="Delete"
                              onClick={() => deleteGroup(g.MenuKey)}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* === TAB 2: Menu Items === */}
            <TabsContent value="items" className="mt-4 flex flex-col gap-4">
              <div>
                <Button
                  onClick={() => {
                    setEditItem({})
                    setItemModal(true)
                  }}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Add Item
                </Button>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/60">
                    <TableRow>
                      <TableHead className={headClass}>Key</TableHead>
                      <TableHead className={headClass}>Menu</TableHead>
                      <TableHead className={headClass}>Name</TableHead>
                      <TableHead className={headClass}>Route</TableHead>
                      <TableHead className={headClass}>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((i) => (
                      <TableRow key={i.ItemKey}>
                        <TableCell>{i.ItemKey}</TableCell>
                        <TableCell>{i.MenuKey}</TableCell>
                        <TableCell>{i.DisplayName}</TableCell>
                        <TableCell>{i.Route}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="icon-sm"
                              variant="outline"
                              aria-label="Edit"
                              onClick={() => {
                                setEditItem(i)
                                setItemModal(true)
                              }}
                            >
                              <Pencil aria-hidden="true" />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="destructive"
                              aria-label="Delete"
                              onClick={() => deleteItem(i.ItemKey)}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* === TAB 3: Role Access === */}
            <TabsContent value="access" className="mt-4 flex flex-col gap-4">
              <div>
                <Button
                  onClick={() => {
                    setEditAccess({})
                    setAccessModal(true)
                  }}
                >
                  <Plus data-icon="inline-start" aria-hidden="true" />
                  Add Access Rule
                </Button>
              </div>

              <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader className="bg-muted/60">
                    <TableRow>
                      <TableHead className={headClass}>Role</TableHead>
                      <TableHead className={headClass}>Menu</TableHead>
                      <TableHead className={headClass}>Item</TableHead>
                      <TableHead className={headClass}>Environment</TableHead>
                      <TableHead className={headClass}>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {access.map((a) => (
                      <TableRow key={a.Id}>
                        <TableCell>{a.RoleCode}</TableCell>
                        <TableCell>{a.MenuKey}</TableCell>
                        <TableCell>{a.ItemKey || '(All Items)'}</TableCell>
                        <TableCell>{a.Environment}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="icon-sm"
                              variant="outline"
                              aria-label="Edit"
                              onClick={() => {
                                setEditAccess(a)
                                setAccessModal(true)
                              }}
                            >
                              <Pencil aria-hidden="true" />
                            </Button>
                            <Button
                              size="icon-sm"
                              variant="destructive"
                              aria-label="Delete"
                              onClick={() => deleteAccess(a.Id)}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* === Modals === */}
      {/* Group Modal */}
      <Dialog open={groupModal} onOpenChange={(o) => !o && setGroupModal(false)}>
        <DialogContent onInteractOutside={preventClose} onEscapeKeyDown={preventClose}>
          <DialogHeader>
            <DialogTitle>{editGroup?.MenuKey ? 'Edit' : 'Add'} Group</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="nav-group-key">Key (e.g., customer)</FieldLabel>
              <Input
                id="nav-group-key"
                value={editGroup?.MenuKey || ''}
                onChange={(e) => setEditGroup({ ...editGroup, MenuKey: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-group-name">Name (e.g., Customer)</FieldLabel>
              <Input
                id="nav-group-name"
                value={editGroup?.DisplayName || ''}
                onChange={(e) => setEditGroup({ ...editGroup, DisplayName: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-group-sort">Sort Order</FieldLabel>
              <Input
                id="nav-group-sort"
                type="number"
                value={editGroup?.SortOrder || 0}
                onChange={(e) =>
                  setEditGroup({ ...editGroup, SortOrder: parseInt(e.target.value) })
                }
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button onClick={saveGroup}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Item Modal */}
      <Dialog open={itemModal} onOpenChange={(o) => !o && setItemModal(false)}>
        <DialogContent onInteractOutside={preventClose} onEscapeKeyDown={preventClose}>
          <DialogHeader>
            <DialogTitle>{editItem?.ItemKey ? 'Edit' : 'Add'} Item</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="nav-item-key">Item Key</FieldLabel>
              <Input
                id="nav-item-key"
                value={editItem?.ItemKey || ''}
                onChange={(e) => setEditItem({ ...editItem, ItemKey: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-item-menu">Menu</FieldLabel>
              <Select
                value={String(editItem?.MenuKey || '')}
                onValueChange={(value) => setEditItem({ ...editItem, MenuKey: value })}
              >
                <SelectTrigger id="nav-item-menu" className="w-full">
                  <SelectValue placeholder="Select Menu" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {groups.map((g) => (
                      <SelectItem key={g.MenuKey} value={String(g.MenuKey)}>
                        {g.DisplayName}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-item-name">Display Name</FieldLabel>
              <Input
                id="nav-item-name"
                value={editItem?.DisplayName || ''}
                onChange={(e) => setEditItem({ ...editItem, DisplayName: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-item-route">Route (e.g., /customer/customers)</FieldLabel>
              <Input
                id="nav-item-route"
                value={editItem?.Route || ''}
                onChange={(e) => setEditItem({ ...editItem, Route: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-item-sort">Sort Order</FieldLabel>
              <Input
                id="nav-item-sort"
                type="number"
                value={editItem?.SortOrder || 0}
                onChange={(e) => setEditItem({ ...editItem, SortOrder: parseInt(e.target.value) })}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button onClick={saveItem}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Access Modal */}
      <Dialog open={accessModal} onOpenChange={(o) => !o && setAccessModal(false)}>
        <DialogContent onInteractOutside={preventClose} onEscapeKeyDown={preventClose}>
          <DialogHeader>
            <DialogTitle>{editAccess?.Id ? 'Edit' : 'Add'} Access Rule</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="nav-access-role">Role</FieldLabel>
              <Select
                value={String(editAccess?.RoleCode || '')}
                onValueChange={(value) => setEditAccess({ ...editAccess, RoleCode: value })}
              >
                <SelectTrigger id="nav-access-role" className="w-full">
                  <SelectValue placeholder="Select Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {roles.map((r) => (
                      <SelectItem key={r.UserRoleCode} value={String(r.UserRoleCode)}>
                        {r.UserRoleCode}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-access-menu">Menu</FieldLabel>
              <Select
                value={String(editAccess?.MenuKey || '')}
                onValueChange={(value) => setEditAccess({ ...editAccess, MenuKey: value })}
              >
                <SelectTrigger id="nav-access-menu" className="w-full">
                  <SelectValue placeholder="Select Menu" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {groups.map((g) => (
                      <SelectItem key={g.MenuKey} value={String(g.MenuKey)}>
                        {g.DisplayName}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-access-item">
                Item (Optional - leave blank for full group)
              </FieldLabel>
              <Select
                value={toSelectValue(editAccess?.ItemKey)}
                onValueChange={(value) =>
                  setEditAccess({ ...editAccess, ItemKey: fromSelectValue(value) || null })
                }
              >
                <SelectTrigger id="nav-access-item" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={NONE_VALUE}>(All Items in Menu)</SelectItem>
                    {items
                      .filter((i) => i.MenuKey === editAccess?.MenuKey)
                      .map((i) => (
                        <SelectItem key={i.ItemKey} value={String(i.ItemKey)}>
                          {i.DisplayName}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-access-env">Environment</FieldLabel>
              <Select
                value={editAccess?.Environment || 'All'}
                onValueChange={(value) => setEditAccess({ ...editAccess, Environment: value })}
              >
                <SelectTrigger id="nav-access-env" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="All">All</SelectItem>
                    <SelectItem value="Production">Production</SelectItem>
                    <SelectItem value="Development">Development</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="nav-access-sort">Sort Order</FieldLabel>
              <Input
                id="nav-access-sort"
                type="number"
                value={editAccess?.SortOrder || 0}
                onChange={(e) =>
                  setEditAccess({ ...editAccess, SortOrder: parseInt(e.target.value) })
                }
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button onClick={saveAccess}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default NavigationAdmin
