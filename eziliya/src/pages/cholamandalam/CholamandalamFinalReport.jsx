
import styles from './CholamandalamFinalReport.module.css'
import quickStyles from './Cholamandalamform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'
import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';


export default function CholamandalamFinalReport() {
  const location = useLocation()
  const [formData, setFormData] = useState(() => location.state?.formData ?? {})
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedReportId, setSavedReportId] = useState(null)
  const reportRef = useRef(null)

  useEffect(() => {
    console.log('=== FINAL REPORT LOADED ===');
    console.log('Location state:', location.state);
    console.log('Form data from state:', location.state?.formData);
    console.log('Number of fields received:', Object.keys(location.state?.formData || {}).length);

    if (location.state?.formData && Object.keys(location.state.formData).length > 0) {
      console.log('Setting form data in final report...');
      console.log('Sample fields from navigation:', {
        applicantsName: location.state.formData.applicantsName,
        dateOfTechnicalInitiation: location.state.formData.dateOfTechnicalInitiation,
        proposalIdApplicationNo: location.state.formData.proposalIdApplicationNo
      });
      // FIXED: Replace entire formData instead of merging
      setFormData(location.state.formData);
      console.log('Form data set successfully');
    } else {
      console.warn('âš ï¸ No form data received from navigation state');
    }
  }, [location.state])

  const pdfFileName = useMemo(() => {
    const safe = (v) =>
      String(v || '')
        .trim()
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 60)

    const date = new Date()
    const yyyy = String(date.getFullYear())
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')

    const base =
      safe(formData.proposalIdApplicationNo) ||
      safe(formData.applicantsName) ||
      `report_${yyyy}${mm}${dd}`

    return `TECHNICAL_VALUATION_${base}_${yyyy}${mm}${dd}.pdf`
  }, [formData.applicantsName, formData.proposalIdApplicationNo])

  // Save report to MongoDB
  const handleSaveReport = async () => {
    if (isSaving) return;

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        toast.error('Please login to save the report');
        return;
      }

      const reportData = {
        ...formData,
        status: 'draft',
        assignedTo: 'office-engineer',
        workflowStage: 'office-engineer'
      };

      let response;
      // Get formId from location state or savedReportId
      const formId = location.state?.formId || savedReportId;

      if (!formId) {
        toast.error('No form ID found. Please start from the form page.');
        return;
      }

      // Update the existing form with final report data
      response = await axios.put(
        `${API_BASE_URL}/ausmall-finance-form/${formId}`,
        reportData
      );

      setSavedReportId(formId);
      toast.success('Final Report saved successfully!');

      console.log('Report saved:', response.data);
    } catch (error) {
      console.error('Error saving report:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save report';
      toast.error(`Save failed: ${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper: prepare a cloned table element for clean PDF rendering
  const prepareTableClone = (tableEl, clonedDoc) => {
    clonedDoc.querySelectorAll('button').forEach(btn => { btn.style.display = 'none' })
    tableEl.querySelectorAll('input[type="file"]').forEach(input => {
      const parent = input.parentElement
      if (parent && !parent.querySelector('img')) { parent.style.display = 'none' } else { input.style.display = 'none' }
    })
    tableEl.querySelectorAll('label').forEach(label => {
      const f = label.getAttribute('for') || ''
      if (f.includes('Upload') || f.includes('photo') || f.includes('Photo') || label.textContent.includes('Upload')) label.style.display = 'none'
    })
    const rowsToRemove = []
    tableEl.querySelectorAll('tr').forEach(row => {
      const hasFile = row.querySelector('input[type="file"]')
      const hasPhotoLabel = row.querySelector('label[for*="photo"], label[for*="Photo"]')
      if (hasFile || hasPhotoLabel) {
        let valid = false
        row.querySelectorAll('img').forEach(img => { if (img.src && img.src !== '' && img.src !== 'null' && !img.src.includes('logo')) valid = true })
        if (!valid) rowsToRemove.push(row)
      }
    })
    rowsToRemove.forEach(row => row.parentNode && row.parentNode.removeChild(row))
    tableEl.style.backgroundColor = '#ffffff'
    tableEl.style.borderCollapse = 'collapse'
    tableEl.style.width = '100%'
    tableEl.style.margin = '0'
    tableEl.style.padding = '0'
    tableEl.querySelectorAll('td, th').forEach(cell => {
      cell.style.backgroundColor = '#ffffff'; cell.style.color = '#000000'; cell.style.border = '1px solid #000000'; cell.style.padding = '8px'
    })
    tableEl.querySelectorAll('input:not([type="file"]), textarea, select').forEach(input => {
      const value = input.value || input.getAttribute('value') || ''
      const span = clonedDoc.createElement('span')
      span.textContent = value
      span.style.cssText = 'display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:13px;font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
      input.parentNode.replaceChild(span, input)
    })
    tableEl.querySelectorAll('label, h1, h2, h3, h4, h5, h6, p, span, div').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color || el.style.color === 'transparent') el.style.color = '#000000'
      el.style.opacity = '1'; el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('name').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color) el.style.color = 'green'
      el.style.opacity = '1'; el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('img').forEach(img => {
      img.style.display = 'block'; img.style.visibility = 'visible'; img.style.opacity = '1'
      if (img.dataset.fixed) {
        // html2canvas does not support object-fit, so lay out the "contain" fit with explicit pixel sizes
        const boxW = parseFloat(img.dataset.boxw)
        const nw = parseFloat(img.dataset.nw)
        const nh = parseFloat(img.dataset.nh)
        const boxH = 300
        if (boxW && nw && nh) {
          const scale = Math.min(boxW / nw, boxH / nh)
          const w = nw * scale
          const h = nh * scale
          img.style.width = `${w}px`
          img.style.height = `${h}px`
          img.style.maxWidth = 'none'
          img.style.objectFit = 'fill'
          img.style.margin = `${(boxH - h) / 2 + 10}px 0 0 ${(boxW - w) / 2}px`
          img.style.backgroundColor = 'transparent'
          const wrap = img.parentElement
          if (wrap) {
            wrap.style.height = `${boxH + 10}px`
            wrap.style.overflow = 'hidden'
          }
        }
        return
      }
      img.style.maxWidth = '100%'; img.style.height = 'auto'
    })
    tableEl.querySelectorAll('caption').forEach(caption => {
      caption.style.display = 'table-caption'; caption.style.captionSide = 'top'; caption.style.backgroundColor = '#ffffff'
      caption.style.padding = '0'; caption.style.margin = '0'; caption.style.border = 'none'; caption.style.width = '100%'; caption.style.textAlign = 'center'
    })
  }

  // Height (px) of canvas content, ignoring blank white rows at the bottom
  const getContentHeightPx = (canvas) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const w = canvas.width
    const step = 40
    let bottom = canvas.height
    while (bottom > 0) {
      const h = Math.min(step, bottom)
      const data = ctx.getImageData(0, bottom - h, w, h).data
      for (let y = h - 1; y >= 0; y--) {
        const rowStart = y * w * 4
        for (let x = 0; x < w * 4; x += 4) {
          if (data[rowStart + x] < 250 || data[rowStart + x + 1] < 250 || data[rowStart + x + 2] < 250) return bottom - h + y + 1
        }
      }
      bottom -= h
    }
    return 0
  }

  const handleDownloadPdf = async () => {
    if (!reportRef.current || isDownloadingPdf) return
    setIsDownloadingPdf(true)
    try {
      const prevScrollX = window.scrollX
      const prevScrollY = window.scrollY
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 600))
      const allTables = Array.from(reportRef.current.querySelectorAll(':scope > table'))
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true, precision: 16 })
      const margin = 8
      const contentWidthMm = pdf.internal.pageSize.getWidth() - margin * 2
      const contentHeightMm = pdf.internal.pageSize.getHeight() - margin * 2
      let pageIndex = 0
      for (let ti = 0; ti < allTables.length; ti++) {
        const tableEl = allTables[ti]
        const hasAnyImage = tableEl.querySelector('img[src]')
        const hasOnlyFileInputs = !hasAnyImage && tableEl.querySelectorAll('input[type="file"]').length > 0 && tableEl.querySelectorAll('tr').length <= 3
        if (hasOnlyFileInputs) continue
        // Record each fixed-size photo's box width and natural size for the clone
        tableEl.querySelectorAll('img[data-fixed]').forEach(img => {
          img.dataset.boxw = img.clientWidth
          img.dataset.nw = img.naturalWidth
          img.dataset.nh = img.naturalHeight
        })
        let tableCanvas = await html2canvas(tableEl, {
          scale: 1.5, useCORS: true, allowTaint: false, backgroundColor: '#ffffff', logging: false,
          scrollX: 0, scrollY: -window.scrollY, windowWidth: tableEl.scrollWidth, windowHeight: tableEl.scrollHeight,
          width: tableEl.scrollWidth, height: tableEl.scrollHeight, imageTimeout: 15000, removeContainer: true, foreignObjectRendering: false,
          onclone: (clonedDoc, clonedEl) => { clonedEl.style.margin = '0'; clonedEl.style.padding = '0'; prepareTableClone(clonedEl, clonedDoc) },
        })
        if (!tableCanvas.width || !tableCanvas.height) continue
        // The canvas height comes from the original table, but the clone is shortened
        // (hidden buttons / removed photo rows), leaving a blank tail that can spill
        // onto an extra blank page. Crop it, and skip fully blank captures.
        const contentPx = getContentHeightPx(tableCanvas)
        if (!contentPx) continue
        if (contentPx < tableCanvas.height) {
          const cropped = document.createElement('canvas')
          cropped.width = tableCanvas.width
          cropped.height = contentPx
          cropped.getContext('2d', { alpha: false }).drawImage(tableCanvas, 0, 0)
          tableCanvas = cropped
        }
        const pxPerMm = tableCanvas.width / contentWidthMm
        const tableHeightMm = tableCanvas.height / pxPerMm
        if (tableHeightMm <= contentHeightMm) {
          if (pageIndex > 0) pdf.addPage()
          pdf.addImage(tableCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentWidthMm, tableHeightMm, undefined, 'FAST')
          pageIndex++
        } else {
          const pageSlicePx = Math.floor(contentHeightMm * pxPerMm)
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = tableCanvas.width
          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false })
          let renderedPx = 0
          while (renderedPx < tableCanvas.height) {
            const slicePx = Math.min(pageSlicePx, tableCanvas.height - renderedPx)
            sliceCanvas.height = slicePx
            sliceCtx.fillStyle = '#ffffff'; sliceCtx.fillRect(0, 0, sliceCanvas.width, slicePx)
            sliceCtx.drawImage(tableCanvas, 0, renderedPx, tableCanvas.width, slicePx, 0, 0, tableCanvas.width, slicePx)
            if (pageIndex > 0) pdf.addPage()
            pdf.addImage(sliceCanvas.toDataURL('image/jpeg', 0.75), 'JPEG', margin, margin, contentWidthMm, slicePx / pxPerMm, undefined, 'FAST')
            renderedPx += slicePx; pageIndex++
          }
        }
      }
      if (pageIndex === 0) { toast.error('Could not capture the report. Please try again.'); return }
      pdf.save(pdfFileName)
      toast.success(`PDF downloaded successfully! (${pageIndex} pages)`)
      window.scrollTo(prevScrollX, prevScrollY)
    } catch (err) {
      console.error('PDF export failed:', err)
      const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
      toast.error(`PDF generation failed: ${message}`)
      alert(`PDF Error: ${message}\nCheck console for details`)
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  const handleChange = (e) => {
    const target = e.target;
    const { name, type, value, files, checked } = target;

    if (!name) return;

    if (type === 'file') {
      const file = files?.[0] || null;
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    // Auto-calculate Forced Sale Value (80% of Total Fair Market Value)
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // When TotalFairMarketValue changes (for Flat/Shop/Office)
      if (name === 'TotalFairMarketValue') {
        const totalFairMarketValue = parseFloat(value) || 0;
        if (totalFairMarketValue > 0) {
          const forcedSaleValue = totalFairMarketValue * 0.8;
          updated.ForcedSaleValue = forcedSaleValue.toFixed(2);
        } else {
          updated.ForcedSaleValue = '';
        }
      }

      // When TotalFairMarketValues changes (for Independent House/Bungalow)
      if (name === 'TotalFairMarketValues') {
        const totalFairMarketValues = parseFloat(value) || 0;
        if (totalFairMarketValues > 0) {
          const forcedSaleValue = totalFairMarketValues * 0.8;
          updated.ForcedSaleValue = forcedSaleValue.toFixed(2);
        } else {
          updated.ForcedSaleValue = '';
        }
      }

      return updated;
    });
  };

  const handleFileChange = (e) => {
    const { name } = e.target;
    const file = e.target.files?.[0];
    if (file) {
      // Convert file to base64 data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, [name]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeletePhoto = (photoName) => {
    setFormData((prev) => ({ ...prev, [photoName]: null }));
  };


  // Extract values from formData
  const nameOfvaluationAgency = formData.nameOfvaluationAgency || '';
  const dateOfTechnicalInitiation = formData.dateOfTechnicalInitiation || '';
  const applicantsName = formData.applicantsName || '';
  const dateOfSiteVisit = formData.dateOfSiteVisit || '';
  const requestFrom = formData.requestFrom || '';
  const dateOfReportRelease = formData.dateOfReportRelease || '';
  const proposalIdApplicationNo = formData.proposalIdApplicationNo || '';
  const transactionType = formData.transactionType || '';
  const requestedFrom = formData.requestedFrom || '';
  const currentOwnerSellerName = formData.currentOwnerSellerName || '';
  const personMetAtSiteName = formData.personMetAtSiteName || '';
  const contactNoForPersonMet = formData.contactNoForPersonMet || '';
  const addressAsPerTRF = formData.addressAsPerTRF || '';
  const addressAsPerLegalDocuments = formData.addressAsPerLegalDocuments || '';
  const addressAsPerActualSite = formData.addressAsPerActualSite || '';
  const documentsProvided = formData.documentsProvided || '';
  const statusHolding = formData.statusHolding || '';
  const deliveryAgency = formData.deliveryAgency || '';
  const typeOfProperty = formData.typeOfProperty || '';
  const stateName = formData.stateName || '';
  const mainLocality = formData.mainLocality || '';
  const subLocality = formData.subLocality || '';
  const Streetonwhichpropertyislocated = formData.Streetonwhichpropertyislocated || '';
  const NearestLandmark = formData.NearestLandmark || '';
  const Pincode = formData.Pincode || '';
  const OccupationStatus = formData.OccupationStatus || '';
  const PropertyUsage = formData.PropertyUsage || '';
  const PropertyIdentifiable = formData.PropertyIdentifiable || '';
  const PropertyDemarcatedSeparatly = formData.PropertyDemarcatedSeparatly || '';
  const PropertyIdentifiedThrough = formData.PropertyIdentifiedThrough || '';
  const CityTownVillage = formData.CityTownVillage || '';
  const RoofConstruction = formData.RoofConstruction || '';
  const TypeOfStructure = formData.TypeOfStructure || '';
  const NoOfFloors = formData.NoOfFloors || '';
  const LocatedOnFloor = formData.LocatedOnFloor || '';
  const ExternalFinishing = formData.ExternalFinishing || '';
  const TypesOfFlooring = formData.TypesOfFlooring || '';
  const PresentAge = formData.PresentAge || '';
  const FuturePhysicalLife = formData.FuturePhysicalLife || '';
  const Latitude = formData.Latitude || '';
  const Longitude = formData.Longitude || '';
  const InfrastructureInArea = formData.InfrastructureInArea || '';
  const ClassOfLocality = formData.ClassOfLocality || '';
  const TypeOfRoad = formData.TypeOfRoad || '';
  const WidthOfRoad = formData.WidthOfRoad || '';
  const Propertyareaiscommunitydominatedare = formData.Propertyareaiscommunitydominatedare || '';

  const DistanceFromBusStop = formData.DistanceFromBusStop || '';
  const DistanceFromMainMarket = formData.DistanceFromMainMarket || '';
  const DistanceFromRailwayStation = formData.DistanceFromRailwayStation || '';
  const PropertyFallsUnderSeismicZone = formData.PropertyFallsUnderSeismicZone || '';
  const PropertyFallsUnderFloodZone = formData.PropertyFallsUnderFloodZone || '';
  const PropertyfallsunderfloodZone = formData.PropertyfallsunderfloodZone || '';
  const PropertyFallsUnderCycloneZone = formData.PropertyFallsUnderCycloneZone || '';
  const PropertyFallsInCRZone = formData.PropertyFallsInCRZone || '';
  const DegreeOfRiskAssociated = formData.DegreeOfRiskAssociated || '';
  const AnyRiskOfDemolition = formData.AnyRiskOfDemolition || '';
  const BoundariesMatching = formData.BoundariesMatching || '';
  const ReasonForNonMatching = formData.ReasonForNonMatching || '';
  const LegalAreaEast = formData.LegalAreaEast || '';
  const LegalAreaWest = formData.LegalAreaWest || '';
  const LegalAreaNorth = formData.LegalAreaNorth || '';
  const LegalAreaSouth = formData.LegalAreaSouth || '';
  const LegalTotalArea = formData.LegalTotalArea || '';
  const ActualAreaEast = formData.ActualAreaEast || '';
  const ActualAreaWest = formData.ActualAreaWest || '';
  const ActualAreaNorth = formData.ActualAreaNorth || '';
  const ActualAreaSouth = formData.ActualAreaSouth || '';
  const ActualTotalArea = formData.ActualTotalArea || '';
  const Floor = formData.Floor || '';
  const Accommodation = formData.Accommodation || '';
  const CarpetAreaSanctioned = formData.CarpetAreaSanctioned || '';
  const CarpetAreaSite = formData.CarpetAreaSite || '';
  const PermissibleArea = formData.PermissibleArea || '';
  const AdoptedArea = formData.AdoptedArea || '';
  const LayoutplanDetails = formData.LayoutplanDetails || '';
  const BuildingSanctionApprovedPlanDetails = formData.BuildingSanctionApprovedPlanDetails || '';
  const CommencementCertificate = formData.CommencementCertificate || '';
  const CompletionCertificate = formData.CompletionCertificate || '';
  const OtherDocuments = formData.OtherDocuments || '';
  const OwnershipDocuments = formData.OwnershipDocuments || '';
  const PropertyOwner = formData.PropertyOwner || '';
  const IfPlansNotAvailable = formData.IfPlansNotAvailable || '';
  const LandPlotArea = formData.LandPlotArea || '';
  const AdoptableBuiltUpArea = formData.AdoptableBuiltUpArea || '';
  const ConstructionCost = formData.ConstructionCost || '';
  const RecommendedRate = formData.RecommendedRate || '';
  const Totalvalue = formData.Totalvalue || '';
  const TotalConstructionValue = formData.TotalConstructionValue || '';
  const SpecialAmenities = formData.SpecialAmenities || '';
  const SpecialsAmenities = formData.SpecialsAmenities || '';
  const AdditionalCosts = formData.AdditionalCosts || '';
  const AdditionalsCost = formData.AdditionalsCost || '';
  const TotalLandValue = formData.TotalLandValue || '';
  const TotalFairMarketValue = formData.TotalFairMarketValue || '';
  const TotalFairMarketValues = formData.TotalFairMarketValues || '';
  const TotalFairMarketValuePresent = formData.TotalFairMarketValuePresent || '';
  const TotalRealizableValue = formData.TotalRealizableValue || '';
  const TotalForcedDistressedValue = formData.TotalForcedDistressedValue || '';
  const TotalForcedDistressedValuePresent = formData.TotalForcedDistressedValuePresent || '';
  const TotalForcedDistressedValuePresents = formData.TotalForcedDistressedValuePresents || '';
  const TotalForcedDistressedValuecomplete = formData.TotalForcedDistressedValuecomplete || '';


  const SBUA = formData.SBUA || '';
  const AdoptedRate = formData.AdoptedRate || '';
  const TotalValue = formData.TotalValue || '';

  const TotalForcedDistressedValuecompletes = formData.TotalForcedDistressedValuecompletes || '';
  const TotalRealizableValuePresents = formData.TotalRealizableValuePresents || '';
  const TotalRealizableValuePresent = formData.TotalRealizableValuePresent || '';

  const PercentageCompletion = formData.PercentageCompletion || '';
  const RecommendedConstructionValue = formData.RecommendedConstructionValue || '';
  const GovernmentGuidelineLand = formData.GovernmentGuidelineLand || '';
  const LandValue = formData.LandValue || '';
  const GovernmentGuidelineFlat = formData.GovernmentGuidelineFlat || '';
  const FlatValue = formData.FlatValue || '';
  const ForcedSaleValue = formData.ForcedSaleValue || '';
  const AverageRental = formData.AverageRental || '';
  const RealizableValue = formData.RealizableValue || '';
  const remark1 = formData.remark1 || '';
  const remark2 = formData.remark2 || '';
  const remark3 = formData.remark3 || '';
  const remark4 = formData.remark4 || '';
  const remark5 = formData.remark5 || '';

  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={quickStyles.quickAccessNav}>
        <h3 className={quickStyles.navTitle}>Quick Access Tools</h3>
        <div className={quickStyles.quickAccessButtons}>
          <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.gmail}`} title="Open Gmail">
            <span className={quickStyles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.whatsapp}`} title="Open WhatsApp">
            <span className={quickStyles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maps}`} title="Open Google Maps">
            <span className={quickStyles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a href="https://chat.openai.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.chatgpt}`} title="Open ChatGPT">
            <span className={quickStyles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a href="https://eASR.igrmaharashtra.gov.in/" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.esar}`} title="Maharashtra eSAR Rates">
            <span className={quickStyles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a href="https://maharera.maharashtra.gov.in" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maharera}`} title="MahaRERA Search Project">
            <span className={quickStyles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button type="button" onClick={() => setShowCalculator(!showCalculator)} className={`${quickStyles.quickAccessBtn} ${quickStyles.calculator}`} title="Stage Calculator">
            <span className={quickStyles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={quickStyles.calculatorModal}>
          <div className={quickStyles.calculatorModalContent}>
            <button className={quickStyles.closeCalculator} onClick={() => setShowCalculator(false)} type="button">
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}

      {/* Debug Info */}
      {Object.keys(formData).length === 0 && (
        <div style={{
          backgroundColor: '#fff3cd',
          border: '2px solid #ffc107',
          padding: '20px',
          margin: '20px 0',
          borderRadius: '8px',
          color: '#856404'
        }}>
          <h2 style={{ margin: '0 0 10px 0', color: '#856404' }}>âš ï¸ No Form Data Received</h2>
          <p style={{ margin: '5px 0', color: '#856404' }}>
            The form was submitted without any data. Please go back and fill out the form before submitting.
          </p>
          <p style={{ margin: '5px 0', fontSize: '14px', color: '#856404' }}>
            Debug: formData has {Object.keys(formData).length} fields
          </p>
        </div>
      )}

      <div className={styles.downloadSection}>
        <button
          onClick={handleSaveReport}
          disabled={isSaving}
          className={styles.saveBtn}
          style={{
            marginRight: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            padding: '12px 24px',
            border: 'none',
            borderRadius: '6px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.6 : 1
          }}
        >
          {isSaving ? 'Saving...' : savedReportId ? 'Update Report' : 'Save Final Report Draft'}
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={isDownloadingPdf}
          className={styles.downloadBtn}
        >
          {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>
      <div
        ref={reportRef}
        data-pdf-root="iflFinance"
        style={{
          position: 'relative',
          ...(formData.firmBackgroundLogo && {
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            backgroundAttachment: 'fixed'
          })
        }}
      >
        {formData.firmBackgroundLogo && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            backgroundImage: `url(${formData.firmBackgroundLogo})`,
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '50%',
            opacity: 0.15,
            filter: 'blur(3px)'
          }} />
        )}
        <table>
          <caption style={{ backgroundColor: 'white', padding: '0', border: '1px' }}>
            <div style={{ border: '2px solid black', padding: '8px', backgroundColor: 'white' }}>
              <div style={{ border: '4px solid #1a1a2e', borderRadius: '0px', overflow: 'hidden', backgroundColor: 'white', boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
                <div style={{ background: 'linear-gradient(90deg, #1a1a2e 0%, #16213e 40%, #e94560 100%)', height: '8px', width: '100%' }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 28px', background: 'linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%)', gap: '20px' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '52px', fontWeight: '900', color: '#1a1a2e', letterSpacing: '4px', fontFamily: 'Georgia, serif', textTransform: 'uppercase', lineHeight: 1.1 }}>SHRIKRISHNA</div>
                    <div style={{ fontSize: '32px', fontWeight: '400', color: '#e94560', letterSpacing: '6px', fontFamily: 'Georgia, serif', textTransform: 'uppercase', marginTop: '4px' }}>CONSULTANCY</div>
                    <div style={{ width: '80%', height: '2px', background: 'linear-gradient(90deg, transparent, #e94560, transparent)', margin: '10px auto' }} />
                    <div style={{ fontSize: '14px', color: '#444', lineHeight: 1.7, fontFamily: 'Arial, sans-serif' }}>
                      <div style={{ fontWeight: '600', color: '#1a1a2e', fontSize: '15px' }}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>
                <div style={{ background: 'linear-gradient(90deg, #e94560 0%, #16213e 60%, #1a1a2e 100%)', height: '5px', width: '100%' }} />
              </div>
            </div>
          </caption>
          <tr>
            <th colSpan="18"><name>PROPRTY DETAILS:</name></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='proposalIdApplicationNo'>Application No :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='branchNameId'>Branch name/ID :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='applicantsName'>Applicant/s Name/s :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='contactNoForPersonMet'>Contact Number:</label></th>
            <th colSpan="5"><input autoComplete="off" type='number' name='contactNoForPersonMet' id='contactNoForPersonMet' value={contactNoForPersonMet} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='dateOfTechnicalInitiation'>Date of Technical Initiation :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='dateOfTechnicalInitiation' id='dateOfTechnicalInitiation' value={dateOfTechnicalInitiation} onChange={handleChange}></input></th>
            <th colSpan={4} ><label for='dateOfReportRelease'>Date of Completion :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}> <label for="nameOfvaluationAgency">Done By:</label></th>
            <th colSpan="14"><input autoComplete="off" list="Name of valuation Agency" name='nameOfvaluationAgency' id='nameOfvaluationAgency' value={nameOfvaluationAgency} onChange={handleChange} />
              <datalist id="Name of valuation Agency">
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGULVishal">VASTUVISHWA , PANKAJ SUDAM BAGUL</option>
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL">VASTUVISHWA , PANKAJ SUDAM BAGUL</option>
              </datalist> </th>
          </tr>


          <tr>
             <th colSpan="18"><name>Property Information</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='currentOwnerSellerName'>Property Owner Namer :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}> <label for='addressAsPerLegalDocuments'>Address of Property :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4} ><label for='addressAsPerActualSite'>ADDRESS OF PROPERTY AS PER THE SITE :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>
          </tr>
          <tr><th colSpan={4}>
            <label for='addressAsPerDocument'>ADDRESS OF PROPERTY AS PER DOCUMENT :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='addressAsPerDocument' id='addressAsPerDocument' value={formData.addressAsPerDocument ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan="18"><name>TECHNICAL VALUATION DETAILS:</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='TypeofProperty'>Type of Property :                                                         </label></th>
            <th colSpan="5"><input autoComplete="off" list="TypeofProperty" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="Bungalow"></option>
                <option value="Row House"></option>
                <option value="Duplex"></option>
                <option value="Shop"></option>
                <option value="Godown"></option>
                <option value="Office"></option>
                <option value="Industrial"></option>
                <option value="Plot"></option>
                <option value="Under-Construction"></option>
              </datalist></th>
            <th colSpan={4}><label for='buildingType'>Building type:                                                         </label></th>
            <th colSpan="5"><input autoComplete="off" list="BuildingTypeList" name='buildingType' id='buildingType' value={formData.buildingType ?? ''} onChange={handleChange} />
              <datalist id='BuildingTypeList'>
                <option value="Flat"></option>
                <option value="Bungalow"></option>
                <option value="Row House"></option>
                <option value="Duplex"></option>
                <option value="Shop"></option>
                <option value="Godown"></option>
                <option value="Office"></option>
                <option value="Industrial"></option>
                <option value="Plot"></option>
                <option value="Under-Construction"></option>
              </datalist></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='dateOfSiteVisit'>Date of Site Visit :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange}></input></th>
            <th colSpan={4}><label for='Streetonwhichpropertyislocated'>Location of the Property :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='Streetonwhichpropertyislocated' id='Streetonwhichpropertyislocated' value={Streetonwhichpropertyislocated} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='name'>Proximity to Civic Amenities Within 3kms:</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='DistanceFromMainMarket' id='DistanceFromMainMarket' value={DistanceFromMainMarket} onChange={handleChange}></input></th>

            <th colSpan={4}><label for="ClassofLocality">Locality for Neighborhood :</label></th>
            <th colSpan="5"><input autoComplete="off" list="Class of Locality" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="Class of Locality">
                <option value="High-end Class"></option>
                <option value="Upper-Mid-end Class"></option>
                <option value="Mid-end Class"></option>
                <option value="Lower Class"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="PropertyUsage">Actual Property Usage :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Shop">Shop</option>
                <option value="Gowdown">Gowdown</option>
                <option value="Office">Office</option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
              </datalist>
            </th>
            <th colSpan={4}><label htmlFor="OccupancyDetails">Occupancy Details :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="OccupancyDetailsList" name='OccupancyDetails' id='OccupancyDetails' value={formData.OccupancyDetails ?? ''} onChange={handleChange} />
              <datalist id="OccupancyDetailsList">
                <option value="Residential">Residential</option>
                <option value="Shop">Shop</option>
                <option value="Gowdown">Gowdown</option>
                <option value="Office">Office</option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="ApprovedPropertyUsage">Approved Property Usages :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="ApprovedPropertyUsageList" name='ApprovedPropertyUsage' id='ApprovedPropertyUsage' value={formData.ApprovedPropertyUsage ?? ''} onChange={handleChange} />
              <datalist id="ApprovedPropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Shop">Shop</option>
                <option value="Gowdown">Gowdown</option>
                <option value="Office">Office</option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
              </datalist>
            </th>
            <th colSpan={4}><label for="Type of Structure">Type of Construction :</label></th>
            <th colSpan="5"><input autoComplete="off" list="Type of Structure" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="Type of Structure">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor="NoOfFloors">No of floor :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list='NoOfFloors' name='NoOfFloors' id='NoOfFloors' value={NoOfFloors} onChange={handleChange} />
              <datalist id="NoOfFloors">
                <option value="Ground + one">Ground + one</option>
                <option value="Ground + two">Ground + two</option>
                <option value="Ground + Three">Ground + Three</option>

              </datalist></th>

            <th colSpan={4}><label htmlFor='LocatedOnFloor'>Status of Property :</label></th>
            <th colSpan="5"><input autoComplete="off" type='number' name='LocatedOnFloor' id='LocatedOnFloor' value={LocatedOnFloor} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label for="AnyriskofDemolition">Whether Property falls within Demolition List :</label></th>
            <th colSpan="5"><input autoComplete="off" list="Any risk of Demolition" name='AnyRiskOfDemolition' id='AnyRiskOfDemolition' value={AnyRiskOfDemolition} onChange={handleChange} />
              <datalist id="Any risk of Demolition">
                <option value="Low"></option>
                <option value="High"></option>
              </datalist><br></br></th>

            <th colSpan={4} ><label for='requestFrom'>Comments:</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='requestFrom' id='requestFrom' value={requestFrom} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='transactionType'>No of units per floor :</label></th>

            <th colSpan="14"><input autoComplete="off" type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange}></input><br></br></th>
          </tr>
           </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th colSpan="18"><name>DISTANCE OF SUBJECT PROPERTY FROM MOJAR TRANSPORTATION MODES:</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='name'>Railway Station (In km's) :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='DistanceFromRailwayStation' id='DistanceFromRailwayStation' value={DistanceFromRailwayStation} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='DistanceFromAirport'>Airport (In km's) :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='DistanceFromAirport' id='DistanceFromAirport' value={formData.DistanceFromAirport ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='DistanceFromBusStop'>Bus Station (In km's) :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr><th colSpan="18"><name>Building Approvals & Related Documents :</name></th></tr>

          <tr>
            <td colSpan={4}> <label htmlFor='LayoutplanDetails'>Layout plan Details :</label></td>
            <td colSpan="14"><input autoComplete="off" type='text' name='LayoutplanDetails' id='LayoutplanDetails' value={LayoutplanDetails} onChange={handleChange}></input><br></br></td>
          </tr>
          <tr><th colSpan={4}><label htmlFor='OtherDocuments'>Sale Deed Number :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='OtherDocuments' id='OtherDocuments' value={OtherDocuments} onChange={handleChange}></input><br></br></th></tr>

          <tr><th colSpan={4}><label htmlFor='ConstructionPermissionDetails'>Construction Permission Detailser :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='ConstructionPermissionDetails' id='ConstructionPermissionDetails' value={formData.ConstructionPermissionDetails ?? ''} onChange={handleChange}></input><br></br></th></tr>

          <tr><th colSpan={4}><label htmlFor='ValuationApproach'>Valuation Approach :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='ValuationApproach' id='ValuationApproach' value={formData.ValuationApproach ?? ''} onChange={handleChange}></input><br></br></th></tr>


          <tr><th colSpan={4} > <label htmlFor='CommencementCertificate'>Date of Commencement of Construction :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='CommencementCertificate' id='CommencementCertificate' value={CommencementCertificate} onChange={handleChange}></input></th></tr>

          <tr><th colSpan={4}><label htmlFor='SpecifyTheDeviation'>Specify the Deviation :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='SpecifyTheDeviation' id='SpecifyTheDeviation' value={formData.SpecifyTheDeviation ?? ''} onChange={handleChange}></input><br></br></th></tr>

          <tr>
            <th colSpan={4}><label htmlFor='BuildingSanctionApprovedPlanDetails'>Building sanction/Approved Plan Details :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='BuildingSanctionApprovedPlanDetails' id='BuildingSanctionApprovedPlanDetails' value={BuildingSanctionApprovedPlanDetails} onChange={handleChange}></input><br></br></th>
          </tr>



          <tr><th colSpan={4}><label htmlFor='CompletionCertificate'>Any Deviation in Construction :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='CompletionCertificate' id='CompletionCertificate' value={CompletionCertificate} onChange={handleChange}></input><br></br></th></tr>

          

          <tr><th colSpan="18"><name>DEMARCATION OF SUBJECT PROPERTY :</name></th></tr>

          <tr className={styles.colwidth} ><th colSpan={4}><name>Particularsn</name></th>
            <th colSpan={7}><name>As per Documents/Plan</name></th>
            <th colSpan={7}><name>Actual at site</name></th></tr>

          <tr> <th colSpan={4}><name> North : </name></th>
            <td colSpan={7}><input autoComplete="off" for='North' type="text" placeholder='' id='East' className={styles.input} /></td>
            <td colSpan={7}> <input autoComplete="off" type="text" placeholder='' className={styles.input} /></td></tr>

          <tr><th colSpan={4}><name> South:</name></th>
            <td colSpan={7} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={7} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td></tr>

          <tr><th colSpan={4}><name> East:</name></th>
            <td colSpan={7}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={7}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td></tr>

          <tr><th colSpan={4}><name> West:</name></th>
            <td colSpan={7}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={7} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td></tr>


          <tr><th colSpan="18"><name>Structural Details :</name></th></tr>

          <tr>
            <th colSpan={4}><label htmlFor="ExternalFinishing">Quality of Construction :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="ExternalFinishingList" name='ExternalFinishing' id='ExternalFinishing' value={ExternalFinishing} onChange={handleChange} />
              <datalist id="ExternalFinishingList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>

            <th colSpan={4}> <label for="Roof Construction">Nature of Building :</label></th>
            <th colSpan="5"><input autoComplete="off" list="Roof Construction" name='RoofConstruction' id='RoofConstruction' value={RoofConstruction} onChange={handleChange} />
              <datalist id="Roof Construction">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Under-Construction"></option>
              </datalist></th>
          </tr>

          <tr>

            <th colSpan={4}> <label for="RoofConstructionType">Roof Construction :</label></th>
            <th colSpan="5"><input autoComplete="off" list="RoofConstructionTypeList" name='RoofConstructionType' id='RoofConstructionType' value={formData.RoofConstructionType ?? ''} onChange={handleChange} />
              <datalist id="RoofConstructionTypeList">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value="Under-Construction"></option>
              </datalist></th>

            <th colSpan={4}><label htmlFor="MaintenanceOfProperty">Maintenance of Property :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="MaintenanceOfPropertyList" name='MaintenanceOfProperty' id='MaintenanceOfProperty' value={formData.MaintenanceOfProperty ?? ''} onChange={handleChange} />
              <datalist id="MaintenanceOfPropertyList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th> </tr>

          <tr><th colSpan={4}><label htmlFor='PresentAge'>Present Age of the property in yrs :</label></th>
            <th colSpan="5"><input autoComplete="off" type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange}></input></th>

            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Residual Age of th Property:</label></th>
            <th colSpan="5"><input autoComplete="off" type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange}></input><br></br></th></tr>

          <tr>
            <th colSpan={4}><label for='requestedFrom'>Year of Construction :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='requestedFrom' id='requestedFrom' value={requestedFrom} onChange={handleChange}></input><br></br></th>

            <th colSpan={4}><label htmlFor="TypesOfFlooring">Types of flooring :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="TypesOfFlooringList" name='TypesOfFlooring' id='TypesOfFlooring' value={TypesOfFlooring} onChange={handleChange} />
              <datalist id="TypesOfFlooringList">
                <option value="Vitrified">Vitrified</option>
                <option value="Granite">Granite</option>
                <option value="Marble">Marble</option>
                <option value="Italian Marble Flooring">Italian Marble Flooring</option>
                <option value="Mosaic tile">Mosaic tile</option>
                <option value="Kota">Kota</option>
              </datalist>
              <br></br>
            </th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor="Finishing"> Finishing :</label></th>
            <th colSpan="5">
              <input autoComplete="off" list="FinishingList" name='Finishing' id='Finishing' value={formData.Finishing ?? ''} onChange={handleChange} />
              <datalist id="FinishingList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
            <th colSpan={4}><label for='DoorsAndWindows'>Doors and Windows :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='DoorsAndWindows' id='DoorsAndWindows' value={formData.DoorsAndWindows ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='FloorWishUsage'>Floor wish usage (On site) :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='FloorWishUsage' id='FloorWishUsage' value={formData.FloorWishUsage ?? ''} onChange={handleChange}></input><br></br></th>
            <th colSpan={4}><label htmlFor='SpecialAmenities'>Amenities Provided :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='SpecialAmenities' id='SpecialAmenities' value={SpecialAmenities} onChange={handleChange} /></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='DetailsOfEncroachment'>Details of Encroachment :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='DetailsOfEncroachment' id='DetailsOfEncroachment' value={formData.DetailsOfEncroachment ?? ''} onChange={handleChange} /></th>
          </tr>
          </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>


          <tr><th colSpan="18"><name>Valuation :</name></th></tr>
          <tr><th colSpan="18"><name>AREA DETAILS :</name></th></tr>

          <tr className={styles.colwidth} ><th colSpan={3}><name>PARTICULARS</name></th>
            <th colSpan={3}><name>AS PER DOCUMENT SQ.FT</name></th>
            <th colSpan={3} ><name>AS PER ACTUAL SQ.FT</name></th>
            <th colSpan={3} ><name>AREA CONSIDER</name></th>
            <th colSpan={3}><name>RATE PER SQ.FT. IN</name></th>
            <th colSpan={3} ><name>TOTAL VALUE IN RS</name></th>
          </tr>
          <tr>
            <th colSpan={3}><name>Land</name></th>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
          </tr>


          <tr><th colSpan="18"><name>Build Up Construction :</name></th></tr>
          <tr><th colSpan="18"><name>PARTICULARS :</name></th></tr>
          <tr><th colSpan="3"><name>GROUND FLOOR  :</name></th>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr><th colSpan="3"><name>FIRST FLOOR  :</name></th>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td  colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr><th colSpan="3"><name>SECOND FLOOR  :</name></th>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr><th colSpan="3"><name>THIRD FLOOR  :</name></th>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={3}><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
          </tr>

          
          <tr><th colSpan="4"><name>TOTAL CONSTRUCTION  :</name></th>
            <td colSpan={14} ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr><th colSpan="18"><name>AMENITIES DETAILS :</name></th></tr>
          <tr>
            <th colSpan={4}><label htmlFor='SpecialAmenities'>Amenities name :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='SpecialAmenities' id='SpecialAmenities' value={SpecialAmenities} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='AdditionalCosts'>	Amenities values :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='AdditionalCosts' id='AdditionalCosts' value={AdditionalCosts} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='SpecialAmenities2'>Amenities name :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='SpecialAmenities2' id='SpecialAmenities2' value={formData.SpecialAmenities2 ?? ''} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='AdditionalCosts2'>	Amenities values :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='AdditionalCosts2' id='AdditionalCosts2' value={formData.AdditionalCosts2 ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='SpecialAmenities3'>Amenities name :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='SpecialAmenities3' id='SpecialAmenities3' value={formData.SpecialAmenities3 ?? ''} onChange={handleChange} /></th>
            <th colSpan={4}><label htmlFor='AdditionalCosts3'>	Amenities values :</label></th>
            <th colSpan="5"> <input autoComplete="off" type='text' name='AdditionalCosts3' id='AdditionalCosts3' value={formData.AdditionalCosts3 ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='TotalAmenitiesValue'>Total Amenities value :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='TotalAmenitiesValue' id='TotalAmenitiesValue' value={formData.TotalAmenitiesValue ?? ''} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='TotalFairMarketValues'>Total Estimate Value :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='TotalFairMarketValues' id='TotalFairMarketValues' value={TotalFairMarketValues} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='name'>Distress Sale Value :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='TotalRealizableValue' id='TotalRealizableValue' value={TotalRealizableValue} onChange={handleChange}></input><br></br></th> </tr>
          <tr>
            <th colSpan={4}><label for='TotalGuidelineValue'>Total Guideline Value :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='TotalGuidelineValue' id='TotalGuidelineValue' value={formData.TotalGuidelineValue ?? ''} onChange={handleChange}></input><br></br></th> </tr>
          <tr>
            <th colSpan={4}><label for='ValuationRemark'>Remark :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='ValuationRemark' id='ValuationRemark' value={formData.ValuationRemark ?? ''} onChange={handleChange}></input><br></br></th> </tr>

          <tr><th colSpan="18"><name>CONSTRUCTION STAGE :</name></th></tr>

          <tr>
            <th colSpan={4}><label for='name'>Stage of Construction :</label></th>
            <th colSpan="14"><input autoComplete="off" type='text' name='RecommendedConstructionValue' id='RecommendedConstructionValue' value={RecommendedConstructionValue} onChange={handleChange}></input><br></br></th></tr>
          <tr>
            <th colSpan={4}><label for='name'>Percentage Completed :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange}></input></th></tr>

          <tr>
            <th colSpan={4}><label for='FSIAsPerLaw'>FSI as Per Law :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='FSIAsPerLaw' id='FSIAsPerLaw' value={formData.FSIAsPerLaw ?? ''} onChange={handleChange}></input></th></tr>
          <tr>
            <th colSpan={4}><label for='ActualFSI'>Actual FSI :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='ActualFSI' id='ActualFSI' value={formData.ActualFSI ?? ''} onChange={handleChange}></input></th></tr>
          <tr>
            <th colSpan={4}><label for='AdditionalConstruction'>Additional Construction at Site (in %) :</label></th>
            <th colSpan="14"> <input autoComplete="off" type='text' name='AdditionalConstruction' id='AdditionalConstruction' value={formData.AdditionalConstruction ?? ''} onChange={handleChange}></input></th></tr>

            </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr><th colSpan="18"><name>GENERAL REMARKS :</name></th></tr>

          <tr>
            <th colSpan={2}><label htmlFor="Remark1">Remark 1 :</label></th>
            <th colSpan={16}>
              <input autoComplete="off"
                type="text"
                id="Remark1"
                name="remark1"
                list="Remark1List"
                value={remark1}
                onChange={handleChange}
              />
              <datalist id="Remark1List">
                <option value="" />
                <option value="Address - " />
                <option value="Area" />
                <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark2">Remark 2 :</label></th>
            <th colSpan={16}>
              <input autoComplete="off"
                type="text"
                id="Remark2"
                name="remark2"
                list="Remark2List"
                value={remark2}
                onChange={handleChange}
              />
              <datalist id="Remark2List">
                <option value="" />
                <option value="Address - " />
                <option value="Area " />
                <option value="Report released on the basis of Sale Deed Draft , Sanction Plan , index II,Commencement Certificate , Approvedn Drawing plan" />
                <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark3">Remark 3 :</label></th>
            <th colSpan={16}>
              <input autoComplete="off"
                type="text"
                id="Remark3"
                name="remark3"
                list="Remark3List"
                value={remark3}
                onChange={handleChange}
              />
              <datalist id="Remark3List">
                <option value="" />
                <option value="Address - " />
                <option value="Area " />
                <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark4">Remark 4 :</label></th>
            <th colSpan={16}>
              <input autoComplete="off"
                type="text"
                id="Remark4"
                name="remark4"
                list="Remark4List"
                value={remark4}
                onChange={handleChange}
              />
              <datalist id="Remark4List">
                <option value="" />
                <option value="Address - " />
                <option value="" />
                <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark5">Remark 5 :</label></th>
            <th colSpan={16}>
              <input autoComplete="off"
                type="text"
                id="Remark5"
                name="remark5"
                list="Remark5List"
                value={remark5}
                onChange={handleChange}
              />
              <datalist id="Remark5List">
                <option value="" />
                <option value="Address - " />
                <option value="Area " />
                <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
              </datalist>
              <br />
            </th>
          </tr>

          <tr><td colSpan={2}> <name>Declartion :</name></td>
            <td colSpan="16"><p> 1 i/We hereby declare that Our Representive <td ><input autoComplete="off" type="text" placeholder='' className={styles.input} /></td>  Physically Inspected the  property.<br></br>
              2 We have no direct or indirect interest in the unit valued.<br></br>
              the information furnished above is true and correct to the best of our Knowledge and belif and takes into account information and our document submitted or shown to us by the client.the client is free to obtain other independant opninons on the same.<br></br>
              3 No Responsibility Is taken for any False Statement,Misrepresentation or Submission Made in the Documents Submitted or for Fraudulent Documents Submitted bye the borrower/representative/developer/institute.<br></br>
              4 Market Value/Fair Market Value is derived In this Report by considering All Attributes In the Locality Which adeversely affects the Markeability.
              of the property and value is Derived Basis on Banks/FI Policies and Norms.<br></br>
              5 This report is released soley for intended Banks/FI,and the content of this report is confidential in the nature and for internal use only.The recipient of this report should not
              disclose this report to any external party and should be strictly used for lending/investing purposes.<br></br>
              6 Legal aspects are beyond the scope of this valuation exercise.<br></br>
              7 Valuation Approach:Market Approach of valuation has been adopted for finding out the fair market value of the subject property.
            </p><br></br></td></tr>

          <tr><th colSpan={4}><label for='name'>Latitude :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='name'>Longitude :</label></th>
            <th colSpan="5"><input autoComplete="off" type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange}></input><br></br></th></tr>
          
           
           </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>

            <td colSpan="18">
              <name>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</name>
              {formData.Uploadphotosatelitemap ? (
                <div>
                  <img
                    src={formData.Uploadphotosatelitemap}
                    alt={formData.Uploadphotosatelitemap_label || 'Satellite Map'}
                    style={{ maxWidth: '100%', height: 'auto', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('Uploadphotosatelitemap')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='Uploadphotosatelitemap'>Upload photo satelite map:</label>
                  <input autoComplete="off" type='file' name='Uploadphotosatelitemap' id='Uploadphotosatelitemap' onChange={handleFileChange} />
                </>
              )}
              <br />
            </td>

          </tr>

         </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr><td colSpan="18"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoHall_label || 'Hall'}:</name>
              {formData.UploadphotoHall ? (
                <div>
                  <img
                    src={formData.UploadphotoHall}
                    alt={formData.UploadphotoHall_label || 'Hall'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoHall')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoHall'>Upload photo Hall:</label>
                  <input autoComplete="off" type='file' name='UploadphotoHall' id='UploadphotoHall' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoKichen_label || 'Kitchen'}:</name>
              {formData.UploadphotoKichen ? (
                <div>
                  <img
                    src={formData.UploadphotoKichen}
                    alt={formData.UploadphotoKichen_label || 'Kitchen'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoKichen')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoKichen'>Upload photo Kitchen:</label>
                  <input autoComplete="off" type='file' name='UploadphotoKichen' id='UploadphotoKichen' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoBedroom_label || 'Bedroom'}:</name>
              {formData.UploadphotoBedroom ? (
                <div>
                  <img
                    src={formData.UploadphotoBedroom}
                    alt={formData.UploadphotoBedroom_label || 'Bedroom'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoBedroom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoBedroom'>Upload photo Bedroom:</label>
                  <input autoComplete="off" type='file' name='UploadphotoBedroom' id='UploadphotoBedroom' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoOtherRoom_label || 'Other Room'}:</name>
              {formData.UploadphotoOtherRoom ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherRoom}
                    alt={formData.UploadphotoOtherRoom_label || 'Other Room'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherRoom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherRoom'>Upload photo other room:</label>
                  <input autoComplete="off" type='file' name='UploadphotoOtherRoom' id='UploadphotoOtherRoom' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>

           </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoOtherPhoto_label || 'Other Photo'}:</name>
              {formData.UploadphotoOtherPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherPhoto}
                    alt={formData.UploadphotoOtherPhoto_label || 'Other Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherPhoto'>Upload photo other photo:</label>
                  <input autoComplete="off" type='file' name='UploadphotoOtherPhoto' id='UploadphotoOtherPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>

            <th colSpan="9">
              <name>{formData.UploadphotoExternalPhoto_label || 'External Photo'}:</name>
              {formData.UploadphotoExternalPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoExternalPhoto}
                    alt={formData.UploadphotoExternalPhoto_label || 'External Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoExternalPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoExternalPhoto'>Upload photo external photo:</label>
                  <input autoComplete="off" type='file' name='UploadphotoExternalPhoto' id='UploadphotoExternalPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoFrontSite_label || 'Front Site'}:</name>
              {formData.UploadphotoFrontSite ? (
                <div>
                  <img
                    src={formData.UploadphotoFrontSite}
                    alt={formData.UploadphotoFrontSite_label || 'Front Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoFrontSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoFrontSite'>Upload photo front site:</label>
                  <input autoComplete="off" type='file' name='UploadphotoFrontSite' id='UploadphotoFrontSite' onChange={handleFileChange} />
                </>
              )}
            </th>


            <th colSpan="9">
              <name>{formData.UploadphotoRoadSite_label || 'Road Site'}:</name>
              {formData.UploadphotoRoadSite ? (
                <div>
                  <img
                    src={formData.UploadphotoRoadSite}
                    alt={formData.UploadphotoRoadSite_label || 'Road Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoRoadSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoRoadSite'>Upload photo road site:</label>
                  <input autoComplete="off" type='file' name='UploadphotoRoadSite' id='UploadphotoRoadSite' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

         </table>

          <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</name>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithProperty}
                    alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label>
                  <input autoComplete="off" type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</name>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithPerson}
                    alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithPerson'>Upload photo selfie with person met at property:</label>
                  <input autoComplete="off" type='file' name='UploadphotoSelfieWithPerson' id='UploadphotoSelfieWithPerson' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

        </table>
      </div>
    </div>
  )
}
