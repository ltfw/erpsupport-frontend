// _nav.js: sidebar menu data. Groups come from the backend (navigations?role=), per user role.
import { useEffect, useState } from 'react'
import axios from 'axios'
import { BarChart3, Folder, Layers, LayoutDashboard, Settings, Users } from 'lucide-react'
import { useAuth } from './contexts/AuthContext'

const mode = import.meta.env.VITE_APP_MODE || 'production'
const ENDPOINT_URL = import.meta.env.VITE_BACKEND_URL

// Backend iconClass values are CoreUI icon names; map them to lucide icons
const ICON_MAP = {
  cilPeople: Users,
  cilApplications: Layers,
  cilChart: BarChart3,
  cilSettings: Settings,
}

// Every signed-in user can open the dashboard, so it always heads the menu
const DASHBOARD_ITEM = {
  name: 'Dashboard',
  to: '/dashboard',
  icon: LayoutDashboard,
}

// Shape: { name, to, icon } for a link, { name, icon, items: [{ name, to }] } for a group
const useNav = () => {
  const { user } = useAuth()
  const [nav, setNav] = useState([])

  useEffect(() => {
    const fetchNav = async () => {
      if (!user?.UserRoleCode) return

      try {
        const response = await axios.get(`${ENDPOINT_URL}navigations?role=${user.UserRoleCode}`)
        const data = response.data.data

        const groups = data
          .map((item) => {
            // Only include items not marked as devOnly in production
            const items = item.items?.filter((sub) => !(mode === 'production' && sub.devOnly)) || []

            // Don't include group if no items left
            if (items.length === 0 && item.type === 'group') return null
            return {
              name: item.menuName,
              icon: ICON_MAP[item.iconClass] || Folder,
              items: items.map((sub) => ({ name: sub.name, to: sub.to })),
            }
          })
          .filter(Boolean)

        setNav([DASHBOARD_ITEM, ...groups])
      } catch (err) {
        console.error('Failed to load navigation', err)
        setNav([DASHBOARD_ITEM])
      }
    }

    fetchNav()
  }, [user])
  return nav
}

export default useNav
